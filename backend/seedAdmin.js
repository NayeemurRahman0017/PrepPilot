import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Admin from './models/Admin.js';
import config from './config/constants.js';

dotenv.config();

const seedAdmin = async () => {
    const mongoUri = config.MONGODB_URI;
    const email = config.ADMIN_EMAIL?.trim().toLowerCase();
    const password = config.ADMIN_PASSWORD;
    const name = config.ADMIN_NAME?.trim() || 'Admin';

    if (!mongoUri) {
        throw new Error('MONGODB_URI must be set.');
    }

    if (!email || !password) {
        throw new Error('ADMIN_EMAIL and ADMIN_PASSWORD must be set.');
    }

    if (password.length < 8) {
        throw new Error('ADMIN_PASSWORD must be at least 8 characters long.');
    }

    await mongoose.connect(mongoUri);
    console.log('Connected to MongoDB.');

    const roleMigration = await Admin.updateMany(
        { role: { $ne: 'Admin' } },
        { $set: { role: 'Admin' } }
    );
    if (roleMigration.modifiedCount > 0) {
        console.log(`Updated ${roleMigration.modifiedCount} admin account(s) to role Admin.`);
    }

    const existingAdmin = await Admin.findOne({ email }).select('_id');

    if (existingAdmin) {
        console.log(`An admin account already exists for ${email}; no account created.`);
        return;
    }

    const admin = await Admin.create({
        name,
        email,
        password,
        role: 'Admin',
        isActive: true,
    });

    console.log('Admin created successfully.');
    console.log(`Email: ${admin.email}`);
    console.log(`Role: ${admin.role}`);
    console.log('Use the credentials configured in your environment to sign in.');
};

seedAdmin()
    .catch((error) => {
        console.error('Failed to seed admin:', error.message);
        process.exitCode = 1;
    })
    .finally(async () => {
        if (mongoose.connection.readyState !== 0) {
            try {
                await mongoose.disconnect();
            } catch (error) {
                console.error('Failed to disconnect from MongoDB:', error.message);
                process.exitCode = 1;
            }
        }
    });
