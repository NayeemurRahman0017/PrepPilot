import mongoose from 'mongoose';
import dns from 'node:dns';
import config from './constants.js';

const connectDB = async () => {
    try {
        const dnsServers = process.env.DNS_SERVERS
            ?.split(',')
            .map((server) => server.trim())
            .filter(Boolean);

        if (dnsServers?.length) {
            dns.setServers(dnsServers);
        }

        const conn = await mongoose.connect(config.MONGODB_URI, {
            serverSelectionTimeoutMS: 15000,
        });
        console.log(`MongoDB Connected: ${conn.connection.host}`);
        console.log(`Database: ${conn.connection.name}`);
        console.log(`Connection String: ${config.MONGODB_URI.replace(/\/\/.*@/, '//<credentials>@')}`);
    } catch (error) {
        console.error(`MongoDB Connection Error: ${error.message}`);
        process.exit(1);
    }
};

export default connectDB;