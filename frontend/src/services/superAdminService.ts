import axiosInstance from './axios';
import adminAxios from './adminAxios';
import type { AxiosRequestConfig } from 'axios';

const request = (
    method: string,
    path: string,
    data?: unknown,
    config?: AxiosRequestConfig,
) => {
    const isAdminSession = Boolean(localStorage.getItem('adminToken'));
    const client = isAdminSession ? adminAxios : axiosInstance;
    const basePath = isAdminSession ? '/admin/superadmin' : '/superadmin';
    return client.request({
        method,
        url: `${basePath}${path}`,
        data,
        ...config,
    });
};

export const superAdminService = {
    getDashboard: () => request('get', '/dashboard'),
    getUsers: (params) => request('get', '/users', undefined, { params }),
    getUser: (id) => request('get', `/users/${id}`),
    createUser: (data) => request('post', '/users', data),
    updateUser: (id, data) => request('put', `/users/${id}`, data),
    deleteUser: (id) => request('delete', `/users/${id}`),
    toggleStatus: (id, data) => request('put', `/users/${id}/status`, data),
    resetPassword: (id, data) => request('post', `/users/${id}/reset-password`, data),
    generateTempPassword: (id) => request('post', `/users/${id}/temp-password`),
    updatePermissions: (id, data) => request('put', `/users/${id}/permissions`, data),
    getModerators: () => request('get', '/moderators'),
    getPermissions: () => request('get', '/permissions'),
    getActivityLogs: (params) => request('get', '/activity-logs', undefined, { params }),
    bulkUpdateStatus: (data) => request('put', '/users/bulk/status', data),
};