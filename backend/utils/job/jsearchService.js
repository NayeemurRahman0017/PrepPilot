import axios from 'axios';
import NodeCache from 'node-cache';
import config from '../../config/constants.js';
import { reserveJSearchRequest } from '../jsearchUsage.js';

const cache = new NodeCache({ stdTTL: config.JOB_CACHE_TTL });

const jsearchClient = axios.create({
    baseURL: config.JSEARCH_BASE_URL,
    headers: {
        'X-RapidAPI-Key': config.JSEARCH_API_KEY,
        'X-RapidAPI-Host': config.JSEARCH_API_HOST,
    },
    timeout: 15000,
});

const dedupeJobs = (jobs) => {
    const seen = new Map();
    return jobs.filter((job) => {

        const key = `${(job.job_title || '').toLowerCase()}|${(job.employer_name || '').toLowerCase()}|${(job.job_city || '').toLowerCase()}`;
        if (seen.has(key)) {

            const existing = seen.get(key);
            if ((job.job_description || '').length > (existing.job_description || '').length) {
                seen.set(key, job);
                return true;
            }
            return false;
        }
        seen.set(key, job);
        return true;
    });
};

export const searchJobs = async (params) => {
    const {
        query,
        location = '',
        country = 'bd',
        page = 1,
        numPages = 1,
        cursor,
        employmentTypes = '',
        datePosted = 'all',
        remoteJobsOnly = false,
        salaryMin = '',
    } = params;

    if (!query || !query.trim()) {
        throw new Error('Search query is required');
    }

    const cacheKey = `search:${JSON.stringify(params)}`;
    const cached = cache.get(cacheKey);
    if (cached) return { ...cached, cacheHit: true };

    try {
        await reserveJSearchRequest('search');
        const searchQuery = location
            ? `${query} in ${location}${country ? ', ' + country.toUpperCase() : ''}`
            : `${query}${country ? ' in ' + country.toUpperCase() : ''}`;

        const requestParams = {
            query: searchQuery,
            num_pages: String(numPages),
            country: country || 'bd',
            date_posted: datePosted,
        };

        if (cursor) {
            requestParams.cursor = cursor;
        }

        if (employmentTypes) {
            requestParams.employment_types = employmentTypes;
        }
        if (remoteJobsOnly) {
            requestParams.remote_jobs_only = 'true';
        }
        if (salaryMin) {
            requestParams.job_min_salary = String(salaryMin);
        }

        const response = await jsearchClient.get('/search-v2', { params: requestParams });

        const jobs = response.data?.data?.jobs || [];
        const nextCursor = response.data?.data?.cursor || null;

        const result = {
            jobs: dedupeJobs(jobs),
            totalJobs: jobs.length,
            page,
            cursor: nextCursor,
            hasMore: Boolean(nextCursor),
            searchQuery,
            cacheHit: false,
        };

        cache.set(cacheKey, result);
        return result;
    } catch (error) {
        console.error('JSearch API Error:', error.response?.data || error.message);
        if (error.code === 'JSEARCH_MONTHLY_LIMIT') throw error;
        if (error.response?.status === 429) {
            throw new Error('Rate limit exceeded. Please try again in a moment.');
        }
        if (error.response?.status === 403) {
            throw new Error('API access denied. Please contact support.');
        }
        throw new Error('Failed to fetch jobs. Please try again.');
    }
};

export const getJobDetails = async (jobId) => {
    if (!jobId) throw new Error('Job ID is required');

    const cacheKey = `details:${jobId}`;
    const cached = cache.get(cacheKey);
    if (cached) return { ...cached, cacheHit: true };

    try {
        await reserveJSearchRequest('details');
        const response = await jsearchClient.get('/job-details', {
            params: { job_id: jobId, extended_publisher_details: 'false' },
        });

        const job = response.data?.data?.[0];
        if (!job) throw new Error('Job not found');

        const result = { ...job, cacheHit: false };
        cache.set(cacheKey, result);
        return result;
    } catch (error) {
        console.error('JSearch Job Details Error:', error.response?.data || error.message);
        if (error.code === 'JSEARCH_MONTHLY_LIMIT') throw error;
        throw new Error('Failed to fetch job details');
    }
};

export default { searchJobs, getJobDetails };