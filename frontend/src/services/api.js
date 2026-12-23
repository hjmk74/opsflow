import axios from 'axios';
const api=axios.create({baseURL:import.meta.env.VITE_API_URL||'http://localhost:5000/api',withCredentials:true});
api.interceptors.request.use(config=>{const token=sessionStorage.getItem('opsflow_access');if(token)config.headers.Authorization=`Bearer ${token}`;return config;});
api.interceptors.response.use(r=>r,async error=>{if(error.response?.status===401 && !error.config?._retry){error.config._retry=true;try{const {data}=await api.post('/auth/refresh');sessionStorage.setItem('opsflow_access',data.data.accessToken);error.config.headers.Authorization=`Bearer ${data.data.accessToken}`;return api(error.config);}catch{sessionStorage.removeItem('opsflow_access');}}return Promise.reject(error);});
export default api;
