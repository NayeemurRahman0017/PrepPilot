import User from '../../models/User.js';
import Resume from '../../models/Resume.js';
import Session from '../../models/Session.js';
import Question from '../../models/Question.js';
import AptitudeTest from '../../models/AptitudeTest.js';
import Admin from '../../models/Admin.js';
import SupportTicket from '../../models/SupportTicket.js';
import { cancelStripeSubscription } from '../../utils/stripeBilling.js';


// Dashboard stats
export const getDashboardStats = async (req, res) => {
    try {
        const now = new Date();
        const thirtyDaysAgo = new Date(now.setDate(now.getDate() - 30));
        const sevenDaysAgo = new Date(new Date().setDate(new Date().getDate() - 7));

        const [
            totalUsers,
            newUsersLast30Days,
            newUsersLast7Days,
            totalResumes,
            totalSessions,
            totalQuestions,
            totalAptitudeTests,
            totalAdmins,
            activeUsers,
        ] = await Promise.all([
            User.countDocuments(),
            User.countDocuments({ createdAt: { $gte: thirtyDaysAgo } }),
            User.countDocuments({ createdAt: { $gte: sevenDaysAgo } }),
            Resume.countDocuments(),
            Session.countDocuments(),
            Question.countDocuments(),
            AptitudeTest.countDocuments(),
            Admin.countDocuments({ isActive: true }),
            User.countDocuments({
                lastLogin: { $gte: sevenDaysAgo },
            }).catch(() => 0),
        ]);

        // Average ATS score
        const avgAtsResult = await Resume.aggregate([
            { $match: { atsScore: { $gt: 0 } } },
            { $group: { _id: null, avgScore: { $avg: '$atsScore' } } },
        ]);
        const avgAtsScore = avgAtsResult[0]?.avgScore
            ? Math.round(avgAtsResult[0].avgScore)
            : 0;

        // Average aptitude score
        const avgAptitudeResult = await AptitudeTest.aggregate([
            { $match: { status: 'completed' } },
            { $group: { _id: null, avgScore: { $avg: '$percentage' } } },
        ]);
        const avgAptitudeScore = avgAptitudeResult[0]?.avgScore
            ? Math.round(avgAptitudeResult[0].avgScore)
            : 0;

        // Registration trend (last 7 days)
        const registrationTrend = await User.aggregate([
            { $match: { createdAt: { $gte: sevenDaysAgo } } },
            {
                $group: {
                    _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
                    count: { $sum: 1 },
                },
            },
            { $sort: { _id: 1 } },
        ]);

        // Activity trend (last 7 days)
        const activityTrend = await Question.aggregate([
            { $match: { createdAt: { $gte: sevenDaysAgo } } },
            {
                $group: {
                    _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
                    count: { $sum: 1 },
                },
            },
            { $sort: { _id: 1 } },
        ]);

        res.status(200).json({
            success: true,
            data: {
                stats: {
                    totalUsers,
                    newUsersLast30Days,
                    newUsersLast7Days,
                    activeUsers,
                    totalResumes,
                    totalSessions,
                    totalQuestions,
                    totalAptitudeTests,
                    totalAdmins,
                    avgAtsScore,
                    avgAptitudeScore,
                },
                trends: {
                    registrationTrend,
                    activityTrend,
                },
            },
        });
    } catch (error) {
        console.error('Dashboard Stats Error:', error);
        res.status(500).json({
            success: false,
            message: 'Server Error',
            error: error.message,
        });
    }
};


// User management
export const getAllUsers = async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const search = req.query.search || "";
        const skip = (page - 1) * limit;

        const query = {};
        if (search) {
            query.$or = [
                { name: { $regex: search, $options: "i" } },
                { email: { $regex: search, $options: "i" } }
            ];
        }

        const [users, total] = await Promise.all([
            User.find(query)
                .select("-password")
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limit),
            User.countDocuments(query)
        ]);

        const enrichedUsers = await Promise.all(
            users.map(async (user) => {
                const [resumeCount, sessionCount, testCount] = await Promise.all([
                    Resume.countDocuments({ user: user._id }),
                    Session.countDocuments({ user: user._id }),
                    AptitudeTest.countDocuments({ user: user._id }),
                ]);

                return {
                    ...user.toObject(),
                    resumeCount,
                    sessionCount,
                    testCount
                };
            })
        );

        res.status(200).json({
            success: true,
            data: enrichedUsers,
            pagination: {
                page,
                limit,
                total,
                pages: Math.ceil(total / limit)
            }
        });
    }
    catch (error) {
        console.error("Get Users Error:", error);
        res.status(500).json({
            success: false,
            message: "Server Error",
            error: error.message
        });
    }
};

export const getUserDetails = async (req, res) => {
    try {
        const user = await User.findById(req.params.id).select("-password");

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        const [resumes, sessions, tests] = await Promise.all([
            Resume.find({ user: user._id }).sort({ createdAt: -1 }),
            Session.find({ user: user._id }).sort({ createdAt: -1 }),
            AptitudeTest.find({ user: user._id }).sort({ createdAt: -1 }),
        ]);

        res.status(200).json({
            success: true,
            data: {
                user,
                resumes,
                sessions,
                tests
            }
        });
    }
    catch (error) {
        res.status(500).json({
            success: false,
            message: "Server Error",
            error: error.message
        });
    }
};

export const deleteUser = async (req, res) => {
    try {
        const user = await User.findById(req.params.id)
            .select('+subscription.stripeSubscriptionId');

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        const sessions = await Session.find({ user: user._id });
        const sessionIds = sessions.map((s) => s._id);

        await cancelStripeSubscription(user.subscription?.stripeSubscriptionId);
        await Promise.all([
            Resume.deleteMany({ user: user._id }),
            Session.deleteMany({ user: user._id }),
            AptitudeTest.deleteMany({ user: user._id }),
            SupportTicket.deleteMany({ user: user._id }),
            Question.deleteMany({ session: { $in: sessionIds } }),
        ]);

        await user.deleteOne();

        res.status(200).json({
            success: true,
            message: "User and all associated data deleted successfully"
        });
    }
    catch (error) {
        console.error("Delete User Error:", error);
        res.status(500).json({
            success: false,
            message: "Server Error",
            error: error.message
        });
    }
};

export const toggleUserStatus = async (req, res) => {
    try {
        const user = await User.findById(req.params.id);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        user.isActive = !user.isActive;
        await user.save();

        res.status(200).json({
            success: true,
            message: `User ${user.isActive ? "activated" : "deactivated"} successfully`,
            data: { isActive: user.isActive }
        });
    }
    catch (error) {
        res.status(500).json({
            success: false,
            message: "Server Error",
            error: error.message
        })
    }
}


// Resume management
export const getAllResumes = async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const skip = (page - 1) * limit;

        const [resumes, total] = await Promise.all([
            Resume.find()
                .populate("user", "name email")
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limit),
            Resume.countDocuments()
        ]);

        res.status(200).json({
            success: true,
            data: resumes,
            pagination: {
                page,
                limit,
                total,
                pages: Math.ceil(total / limit)
            }
        });
    }
    catch (error) {
        res.status(500).json({
            success: false,
            message: "Server Error",
            error: error.message
        });
    }
};

export const deleteResume = async (req, res) => {
    try {
        const resume = await Resume.findByIdAndDelete(req.params.id);

        if (!resume) {
            return res.status(404).json({
                success: false,
                message: "Resume not found"
            });
        }

        res.status(200).json({
            success: true,
            message: "Resume deleted successfully"
        });
    }
    catch (error) {
        res.status(500).json({
            success: false,
            message: "Server Error",
            error: error.message
        });
    }
};


// Aptitude test management
export const getAllAptitudeTests = async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const skip = (page - 1) * limit;

        const [tests, total] = await Promise.all([
            AptitudeTest.find()
                .populate("user", "name email")
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limit),
            AptitudeTest.countDocuments(),
        ]);

        res.status(200).json({
            success: true,
            data: tests,
            pagination: {
                page,
                limit,
                total,
                pages: Math.ceil(total / limit),
            },
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Server Error",
            error: error.message,
        });
    }
};


// Admin management
export const getAllAdmins = async (req, res) => {
    try {
        const admins = await Admin.find()
            .select("-password")
            .sort({ createdAt: -1 })

        res.status(200).json({
            success: true,
            data: admins
        });
    }
    catch (error) {
        res.status(500).json({
            success: false,
            message: "Server Error",
            error: error.message
        });
    }
};

export const toggleAdminStatus = async (req, res) => {
    try {
        const admin = await Admin.findById(req.params.id);

        if (!admin) {
            return res.status(404).json({
                success: false,
                message: "Admin not found"
            });
        }

        if (admin._id.toString() === req.admin._id.toString()) {
            return res.status(400).json({
                success: false,
                message: "You cannot deactivate your own account"
            });
        }

        admin.isActive = !admin.isActive;
        await admin.save();

        res.status(200).json({
            success: true,
            message: `Admin ${admin.isActive ? "activated" : "deactivated"} successfully`
        });
    }
    catch (error) {
        res.status(500).json({
            success: false,
            message: "Server Error",
            error: error.message
        });
    }
};

export const deleteAdmin = async (req, res) => {
    try {
        if (req.params.id === req.admin._id.toString()) {
            return res.status(400).json({
                success: false,
                message: "You cannot delete your own account"
            });
        }

        const admin = await Admin.findByIdAndDelete(req.params.id);

        if (!admin) {
            return res.status(404).json({
                success: false,
                message: "Admin not found"
            });
        }

        res.status(200).json({
            success: true,
            message: "Admin deleted successfully"
        });
    }
    catch (error) {
        res.status(500).json({
            success: false,
            message: "Server Error",
            error: error.message
        });
    }
};
