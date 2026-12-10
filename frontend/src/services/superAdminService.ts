import axiosInstance from './axios';
import { adminAxios } from '../context/AdminContext';
import type { AxiosRequestConfig, Method } from 'axios';

type RequestData = Record<string, unknown>;
type QueryParams = Record<string, unknown>;
type Id = string | number;

const request = (
  method: Method,
  path: string,
  data?: unknown,
  config?: AxiosRequestConfig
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
  getDashboard: () =>
    request('get', '/dashboard'),

  getUsers: (params: QueryParams) =>
    request('get', '/users', undefined, { params }),

  getUser: (id: Id) =>
    request('get', `/users/${id}`),

  createUser: (data: RequestData) =>
    request('post', '/users', data),

  updateUser: (id: Id, data: RequestData) =>
    request('put', `/users/${id}`, data),

  deleteUser: (id: Id) =>
    request('delete', `/users/${id}`),

  toggleStatus: (id: Id, data: RequestData) =>
    request('put', `/users/${id}/status`, data),

  resetPassword: (id: Id, data: RequestData) =>
    request('post', `/users/${id}/reset-password`, data),

  generateTempPassword: (id: Id) =>
    request('post', `/users/${id}/temp-password`),

  updatePermissions: (id: Id, data: RequestData) =>
    request('put', `/users/${id}/permissions`, data),

  getModerators: () =>
    request('get', '/moderators'),

  getPermissions: () =>
    request('get', '/permissions'),

  getActivityLogs: (params: QueryParams) =>
    request('get', '/activity-logs', undefined, { params }),

  bulkUpdateStatus: (data: RequestData) =>
    request('put', '/users/bulk/status', data),
};