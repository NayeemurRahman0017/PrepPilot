import dotenv from 'dotenv';
dotenv.config();

export const config = {
    ADMIN_JWT_SECRET: process.env.ADMIN_JWT_SECRET,
    ADMIN_SECRET_KEY: process.env.ADMIN_SECRET_KEY,
    ADMIN_NAME: process.env.ADMIN_NAME,
    ADMIN_EMAIL: process.env.ADMIN_EMAIL,
    ADMIN_PASSWORD: process.env.ADMIN_PASSWORD,
    JWT_SECRET: process.env.JWT_SECRET,
    JWT_EXPIRE: process.env.JWT_EXPIRE,
    COOKIE_EXPIRE: 7,
    CLOUDINARY_CLOUD_NAME: process.env.CLOUDINARY_CLOUD_NAME,
    CLOUDINARY_API_KEY: process.env.CLOUDINARY_API_KEY,
    CLOUDINARY_API_SECRET: process.env.CLOUDINARY_API_SECRET,
    PORT: process.env.PORT,
    FRONTEND_URL: process.env.FRONTEND_URL,
    MONGODB_URI: process.env.MONGODB_URI,
    JSEARCH_API_KEY: process.env.JSEARCH_API_KEY,
    JSEARCH_API_HOST: process.env.JSEARCH_API_HOST,
    JSEARCH_BASE_URL: process.env.JSEARCH_BASE_URL,
    JSEARCH_MONTHLY_REQUEST_LIMIT: process.env.JSEARCH_MONTHLY_REQUEST_LIMIT,
    JOB_CACHE_TTL: 60 * 30,
    MATCH_SCORE_WEIGHTS: {
        technicalSkills: 35,
        workExperience: 25,
        education: 15,
        responsibilities: 15,
        otherRequirements: 10,
    }
};

export default config;