import dotenv from 'dotenv';
dotenv.config();

// Mongoose/MongoDB silently fall back to the default `test` database when the
// connection string has no database in its path (e.g. "...mongodb.net:27017/?ssl=true").
// PrepPilot data must live in the `preppilot` database, so append the name
// whenever the URI omits it. Set MONGODB_DB_NAME to override the default.
const DEFAULT_DB_NAME = process.env.MONGODB_DB_NAME?.trim() || 'preppilot';

export const withDatabaseName = (uri, dbName = DEFAULT_DB_NAME) => {
    if (!uri || !dbName) return uri;

    const queryIndex = uri.indexOf('?');
    const base = queryIndex === -1 ? uri : uri.slice(0, queryIndex);
    const query = queryIndex === -1 ? '' : uri.slice(queryIndex);

    const schemeEnd = base.indexOf('://');
    if (schemeEnd === -1) return uri;

    const authorityAndPath = base.slice(schemeEnd + 3);
    const pathStart = authorityAndPath.indexOf('/');
    const path = pathStart === -1 ? '' : authorityAndPath.slice(pathStart + 1);

    // The URI already names a database; leave it untouched.
    if (path) return uri;

    return `${base.replace(/\/+$/, '')}/${dbName}${query}`;
};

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
    MONGODB_URI: withDatabaseName(process.env.MONGODB_URI),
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