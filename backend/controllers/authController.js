import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { fromNodeHeaders } from 'better-auth/node';
import User from '../models/User.js';
import { getAuth } from '../config/auth.js';
import config from '../config/constants.js';
import cloudinary from '../config/cloudinary.js';
import { cancelStripeSubscription } from '../utils/stripeBilling.js';
import { validateStrongPassword } from '../utils/passwordValidation.js';

const generateToken = (userId) => {
  return jwt.sign({ id: userId }, config.JWT_SECRET, {
    expiresIn: config.JWT_EXPIRE || '7d',
  });
};

const getTokenCookieOptions = () => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  maxAge: 7 * 24 * 60 * 60 * 1000,
  sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
  path: '/',
});

const createUserFromAuthSession = async (authUser, accountType, company) => {
  const email = authUser.email.trim().toLowerCase();
  let user = await User.findOne({ email });
  if (user) {
    return user;
  }

  const isJobPosterRequest = accountType === 'jobposter';
  try {
    user = await User.create({
      name: authUser.name,
      email,
      profileImage: authUser.image || 'default-avatar.png',
      role: 'user',
      requestedRole: isJobPosterRequest ? 'jobposter' : 'user',
      roleRequestStatus: isJobPosterRequest ? 'pending' : 'none',
      company: typeof company === 'string' ? company.trim() : '',
    });
  } catch (error) {
    if (error.code !== 11000) {
      throw error;
    }

    user = await User.findOne({ email });
    if (!user) {
      throw error;
    }
  }

  return user;
};

export const issueAuthToken = async (req, res) => {
  try {
    const authSession = await getAuth().api.getSession({
      headers: fromNodeHeaders(req.headers),
    });

    if (!authSession) {
      return res.status(401).json({
        success: false,
        message: 'A valid Better Auth session is required',
      });
    }

    const { accountType = 'user', company = '' } = req.body || {};
    if (!['user', 'jobposter'].includes(accountType)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid account type',
      });
    }

    if (accountType === 'jobposter' && (!company || !company.trim())) {
      return res.status(400).json({
        success: false,
        message: 'Company name is required for a Job Poster account',
      });
    }

    const user = await createUserFromAuthSession(authSession.user, accountType, company);
    if (!user.isActive()) {
      return res.status(403).json({
        success: false,
        message: 'User account is deactivated',
      });
    }

    // Idempotent: the frontend exchanges the session on every page load, so
    // only refresh counters and re-issue the cookie when it is missing/expired
    // or belongs to a different user.
    const existingToken = req.cookies?.token;
    let hasValidAppSession = false;
    if (existingToken) {
      try {
        const decoded = jwt.verify(existingToken, config.JWT_SECRET);
        hasValidAppSession = decoded?.id === String(user._id);
      } catch {
        hasValidAppSession = false;
      }
    }

    if (!hasValidAppSession) {
      user.lastLogin = new Date();
      user.loginCount = (user.loginCount || 0) + 1;
      await user.save();

      const token = generateToken(user._id);
      res.cookie('token', token, getTokenCookieOptions());
    }

    return res.status(200).json({ success: true });
  } catch (error) {
    console.error('Better Auth token exchange error:', error);
    return res.status(500).json({
      success: false,
      message: 'Unable to establish an application session',
    });
  }
};

export const register = async (req, res) => {
  try {
    const { name, email, password, accountType, company } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide name, email and password',
      });
    }

    if (accountType === 'jobposter' && (!company || !company.trim())) {
      return res.status(400).json({
        success: false,
        message: 'Company name is required for a Job Poster account',
      });
    }

    const passwordError = validateStrongPassword(password);
    if (passwordError) {
      return res.status(400).json({
        success: false,
        message: passwordError,
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const userExists = await User.findOne({ email: normalizedEmail });
    if (userExists) {
      return res.status(400).json({
        success: false,
        message: 'User already exists with this email',
      });
    }

    const isJobPosterRequest =
      accountType === 'jobposter';

    const user = await User.create({
      name,
      email: normalizedEmail,
      password,
      role: 'user',
      requestedRole: isJobPosterRequest ? 'jobposter' : 'user',
      roleRequestStatus: isJobPosterRequest ? 'pending' : 'none',
      company: typeof company === 'string' ? company.trim() : '',
    });

    const token = generateToken(user._id);

    res.cookie('token', token, getTokenCookieOptions());

    res.status(201).json({
      success: true,
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        requestedRole: user.requestedRole,
        roleRequestStatus: user.roleRequestStatus,
        company: user.company,
        permissions: user.permissions,
        status: user.status,
        profileImage: user.profileImage,
        createdAt: user.createdAt,
      },
    });

  } catch (error) {
    console.error('Registration Error:', error);

    res.status(500).json({
      success: false,
      message: 'Server Error',
      error: error.message,
      stack: process.env.NODE_ENV === 'development' ? error.stack : undefined,
    });
  }
};

export const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide email and password',
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const authUserExists = await mongoose.connection.db
      .collection('auth_user')
      .findOne({ email: normalizedEmail });
    if (authUserExists) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials',
      });
    }

    const user = await User.findOne({ email: normalizedEmail }).select('+password');

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials',
      });
    }

    if (user.status === 'suspended') {
      return res.status(403).json({
        success: false,
        message: `Account suspended: ${user.suspendedReason || 'Contact support for details'}`,
      });
    }

    if (user.status === 'inactive') {
      return res.status(403).json({
        success: false,
        message: 'Account is inactive. Contact administrator.',
      });
    }

    const isPasswordMatch = await user.matchPassword(password);

    if (!isPasswordMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials',
      });
    }

    user.lastLogin = new Date();
    user.loginCount = (user.loginCount || 0) + 1;
    await user.save();

    const token = generateToken(user._id);

    res.cookie('token', token, getTokenCookieOptions());

    res.status(200).json({
      success: true,
      token,
      mustChangePassword: user.mustChangePassword,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        requestedRole: user.requestedRole,
        roleRequestStatus: user.roleRequestStatus,
        company: user.company,
        permissions: user.permissions,
        status: user.status,
        profileImage: user.profileImage,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server Error',
      error: error.message,
    });
  }
};

export const getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    res.status(200).json({
      success: true,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        requestedRole: user.requestedRole,
        roleRequestStatus: user.roleRequestStatus,
        company: user.company,
        permissions: user.permissions || [],
        status: user.status,
        profileImage: user.profileImage,
        phone: user.phone,
        location: user.location,
        bio: user.bio,
        jobTitle: user.jobTitle,
        company: user.company,
        website: user.website,
        linkedin: user.linkedin,
        github: user.github,
        twitter: user.twitter,
        portfolio: user.portfolio,
        skills: user.skills,
        languages: user.languages,
        preferences: user.preferences,
        createdAt: user.createdAt,
        lastLogin: user.lastLogin,
      },
    });

  } catch (error) {
    console.error('Profile Error:', error);
    res.status(500).json({
      success: false,
      message: 'Server Error',
      error: error.message,
    });
  }
};

export const logout = async (req, res) => {
  res.clearCookie('token', getTokenCookieOptions());

  res.status(200).json({
    success: true,
    message: 'Logged out successfully',
  });
};

export const updatePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        message: 'Please provide current and new password',
      });
    }

    const passwordError = validateStrongPassword(newPassword);
    if (passwordError) {
      return res.status(400).json({
        success: false,
        message: passwordError,
      });
    }

    if (currentPassword === newPassword) {
      return res.status(400).json({
        success: false,
        message: 'New password must be different from current password',
      });
    }

    const auth = getAuth();
    const authSession = await auth.api.getSession({
      headers: fromNodeHeaders(req.headers),
    });

    if (authSession) {
      await auth.api.changePassword({
        body: {
          currentPassword,
          newPassword,
          revokeOtherSessions: true,
        },
        headers: fromNodeHeaders(req.headers),
      });
      await User.findByIdAndUpdate(req.user._id, { mustChangePassword: false });
      return res.status(200).json({
        success: true,
        message: 'Password updated successfully',
      });
    }

    const user = await User.findById(req.user._id).select('+password');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    const isMatch = await user.matchPassword(currentPassword);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Current password is incorrect',
      });
    }

    user.password = newPassword;
    user.mustChangePassword = false;
    await user.save();

    res.status(200).json({
      success: true,
      message: 'Password updated successfully',
    });
  } catch (error) {
    console.error('Update Password Error:', error);
    res.status(500).json({
      success: false,
      message: 'Server Error',
      error: error.message,
    });
  }
};

export const updateProfile = async (req, res) => {
  try {
    const {
      name,
      email,
      phone,
      location,
      bio,
      jobTitle,
      company,
      website,
      linkedin,
      github,
      twitter,
      portfolio,
      skills,
      languages,
    } = req.body;

    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    if (email && email !== user.email) {
      const emailExists = await User.findOne({ email });
      if (emailExists) {
        return res.status(400).json({
          success: false,
          message: 'Email already in use',
        });
      }
      user.email = email;
    }

    if (name) user.name = name;
    if (phone !== undefined) user.phone = phone;
    if (location !== undefined) user.location = location;
    if (bio !== undefined) user.bio = bio;
    if (jobTitle !== undefined) user.jobTitle = jobTitle;
    if (company !== undefined) user.company = company;
    if (website !== undefined) user.website = website;
    if (linkedin !== undefined) user.linkedin = linkedin;
    if (github !== undefined) user.github = github;
    if (twitter !== undefined) user.twitter = twitter;
    if (portfolio !== undefined) user.portfolio = portfolio;
    if (skills !== undefined) user.skills = skills;
    if (languages !== undefined) user.languages = languages;

    await user.save();

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        location: user.location,
        bio: user.bio,
        jobTitle: user.jobTitle,
        company: user.company,
        website: user.website,
        linkedin: user.linkedin,
        github: user.github,
        twitter: user.twitter,
        portfolio: user.portfolio,
        skills: user.skills,
        languages: user.languages,
        profileImage: user.profileImage,
        role: user.role,
        createdAt: user.createdAt,
      },
    });
  } catch (error) {
    console.error('Update Profile Error:', error);
    res.status(500).json({
      success: false,
      message: 'Server Error',
      error: error.message,
    });
  }
};

export const updateProfileImage = async (req, res) => {
  try {
    const { image } = req.body;

    if (typeof image !== 'string' || !image) {
      return res.status(400).json({
        success: false,
        message: 'Please provide an image',
      });
    }

    if (!image.startsWith('data:image/')) {
      return res.status(400).json({
        success: false,
        message: 'Invalid image format',
      });
    }

    if (image.length > 2 * 1024 * 1024 * 1.4) {
      return res.status(400).json({
        success: false,
        message: 'Image must be less than 2MB',
      });
    }

    const user = await User.findById(req.user._id).select('+profileImagePublicId');
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    const previousPublicId = user.profileImagePublicId;
    const uploadedImage = await cloudinary.uploader.upload(image, {
      folder: 'profile-images',
      resource_type: 'image',
    });

    user.profileImage = uploadedImage.secure_url;
    user.profileImagePublicId = uploadedImage.public_id;

    try {
      await user.save();
    } catch (error) {
      try {
        await cloudinary.uploader.destroy(uploadedImage.public_id, {
          resource_type: 'image',
        });
      } catch (cleanupError) {
        console.error('Failed to remove uploaded profile image after save failure:', cleanupError);
      }
      throw error;
    }

    if (previousPublicId && previousPublicId !== uploadedImage.public_id) {
      try {
        await cloudinary.uploader.destroy(previousPublicId, {
          resource_type: 'image',
        });
      } catch (cleanupError) {
        console.error('Failed to remove previous profile image:', cleanupError);
      }
    }

    res.status(200).json({
      success: true,
      message: 'Profile image updated',
      profileImage: uploadedImage.secure_url,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server Error',
      error: error.message,
    });
  }
};

export const deleteAccount = async (req, res) => {
  try {
    const { password } = req.body;

    if (!password) {
      return res.status(400).json({
        success: false,
        message: 'Password is required to delete account',
      });
    }

    const user = await User.findById(req.user._id)
      .select('+password +subscription.stripeSubscriptionId');

    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid password',
      });
    }

    if (user.role === 'superadmin') {
      const count = await User.countDocuments({ role: 'superadmin' });
      if (count <= 1) {
        return res.status(400).json({
          success: false,
          message: 'Cannot delete the last Super Admin account',
        });
      }
    }

    const Resume = (await import('../models/Resume.js')).default;
    const Session = (await import('../models/Session.js')).default;
    const SavedJob = (await import('../models/SavedJob.js')).default;
    const Application = (await import('../models/Application.js')).default;
    const AptitudeTest = (await import('../models/AptitudeTest.js')).default;
    const SupportTicket = (await import('../models/SupportTicket.js')).default;

    await cancelStripeSubscription(user.subscription?.stripeSubscriptionId);
    await Promise.all([
      Resume.deleteMany({ user: user._id }),
      Session.deleteMany({ user: user._id }),
      SavedJob.deleteMany({ user: user._id }),
      Application.deleteMany({ user: user._id }),
      AptitudeTest.deleteMany({ user: user._id }),
      SupportTicket.deleteMany({ user: user._id }),
    ]);

    await user.deleteOne();

    res.cookie('token', 'none', {
      httpOnly: true,
      expires: new Date(Date.now() + 10 * 1000),
    });

    res.status(200).json({
      success: true,
      message: 'Account deleted successfully',
    });
  } catch (error) {
    console.error('Delete Account Error:', error);
    res.status(500).json({
      success: false,
      message: 'Server Error',
      error: error.message,
    });
  }
};

export const getUserStats = async (req, res) => {
  try {
    const Resume = (await import('../models/Resume.js')).default;
    const Session = (await import('../models/Session.js')).default;
    const SavedJob = (await import('../models/SavedJob.js')).default;
    const Application = (await import('../models/Application.js')).default;
    const AptitudeTest = (await import('../models/AptitudeTest.js')).default;

    const [resumes, sessions, savedJobs, applications, tests] = await Promise.all([
      Resume.countDocuments({ user: req.user._id }),
      Session.countDocuments({ user: req.user._id }),
      SavedJob.countDocuments({ user: req.user._id }),
      Application.countDocuments({ user: req.user._id }),
      AptitudeTest.countDocuments({ user: req.user._id, status: 'completed' }),
    ]);

    res.status(200).json({
      success: true,
      data: {
        resumes,
        sessions,
        savedJobs,
        applications,
        tests,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server Error',
      error: error.message,
    });
  }
};