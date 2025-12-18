import axios from 'axios';

const API_BASE_URL = 'http://localhost:8000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  paramsSerializer: {
    serialize: (params: Record<string, any>) => {
      const searchParams = new URLSearchParams();

      Object.entries(params).forEach(([key, value]) => {
        if (value === undefined || value === null) {
          return;
        }

        if (Array.isArray(value)) {
          value.forEach((v) => {
            searchParams.append(key, String(v));
          });
        } else {
          searchParams.append(key, String(value));
        }
      });

      return searchParams.toString();
    },
  },
});

// Request interceptor to add the auth token to headers
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle 401
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      authService.logout();
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Auth endpoints
export const authService = {
  login: (credentials: FormData) => axios.post(`${API_BASE_URL}/auth/login`, credentials),
  logout: () => {
    localStorage.removeItem('token');
    localStorage.removeItem('username');
  },
  isAuthenticated: () => !!localStorage.getItem('token'),
};

// Expert endpoints
export const expertService = {
  search: (params: {
    skill?: string;
    skills?: string[];
    level?: number;
    location?: string;
    department?: string;
    experience?: number;
    limit?: number;
    skip?: number;
  }) => api.get('/experts/search', { params }),

  getById: (id: string) => api.get(`/experts/${id}`),

  getNetwork: (id: string, hops?: number) =>
    api.get(`/experts/${id}/network`, { params: { hops } }),

  update: (id: string, data: any) => api.put(`/experts/${id}`, data),

  create: (data: any) => api.post('/experts', data),

  delete: (id: string) => api.delete(`/experts/${id}`),

  getLocations: () => api.get('/experts/locations/list'),
  getDepartments: () => api.get('/experts/departments/list'),
};

// Document endpoints
export const documentService = {
  search: (params: {
    q?: string;
    type?: string;
    topic?: string;
    min_rating?: number;
    limit?: number;
    skip?: number;
  }) => api.get('/documents/search', { params }),

  getById: (id: string) => api.get(`/documents/${id}`),

  getSimilar: (id: string, limit?: number) =>
    api.get(`/documents/similar/${id}`, { params: { limit } }),

  getTypes: () => api.get('/documents/types/list'),

  getExperts: (id: string) => api.get(`/documents/experts/${id}`),

  create: (payload: {
    title: string;
    type: string;
    topic: string;
    author: string;
    date?: string | null;
    views: number;
    rating: number;
    content?: string | null;
  }) => api.post('/documents', payload),

  update: (
    id: string,
    payload: Partial<{
      title: string;
      type: string;
      topic: string;
      author: string;
      date: string | null;
      views: number;
      rating: number;
      content: string | null;
    }>
  ) => api.put(`/documents/${id}`, payload),

  delete: (id: string) => api.delete(`/documents/${id}`),
};

// Graph endpoints
export const graphService = {
  getNodes: (nodeType?: string, limit?: number, q?: string) =>
    api.get('/graph/nodes', { params: { node_type: nodeType, limit, q } }),

  expand: (nodeId: string, hops?: number) =>
    api.get(`/graph/expand/${nodeId}`, { params: { hops } }),

  findPath: (fromId: string, toId: string) =>
    api.get('/graph/path', { params: { from_id: fromId, to_id: toId } }),

  getStats: () => api.get('/graph/stats'),
};

// Learning endpoints
export const learningService = {
  generatePath: (currentSkills: string[], targetSkill: string) =>
    api.post('/learning/path', { current_skills: currentSkills, target_skill: targetSkill }),

  getMentors: (skill: string, limit?: number) =>
    api.get(`/learning/mentors/${skill}`, { params: { limit } }),

  getRecommendedSkills: (current: string[], limit: number = 5) =>
    api.get('/learning/skills/recommended', { params: { current_skills: current, limit } }),
  getSkills: () => api.get('/learning/skills/list'),
};

// Dashboard endpoints
export const dashboardService = {
  getStats: () => api.get('/dashboard/stats'),
  getTopSkills: (limit?: number) => api.get('/dashboard/top-skills', { params: { limit } }),
  getSkillGaps: (limit?: number) => api.get('/dashboard/skill-gaps', { params: { limit } }),
  getDepartments: () => api.get('/dashboard/departments'),
  getSkillDistribution: () => api.get('/dashboard/skill-distribution'),
  getProjectStatus: () => api.get('/dashboard/project-status'),
  getCollaborationRate: () => api.get('/dashboard/collaboration-rate'),
  getKnowledgeSilos: () => api.get('/dashboard/knowledge-silos'),
};

export default api;
