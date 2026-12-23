import {createContext,useContext,useEffect,useState} from 'react';
import api from '../services/api';
const AuthContext=createContext(null);
export function AuthProvider({children}){const [user,setUser]=useState(null),[ready,setReady]=useState(false);
 useEffect(()=>{const token=sessionStorage.getItem('opsflow_access');if(!token){setReady(true);return;}api.get('/auth/me').then(r=>setUser(r.data.data.user)).catch(()=>sessionStorage.removeItem('opsflow_access')).finally(()=>setReady(true));},[]);
 const login=async(email,password)=>{const {data}=await api.post('/auth/login',{email,password});sessionStorage.setItem('opsflow_access',data.data.accessToken);setUser(data.data.user);return data.data.user;};
 const logout=async()=>{try{await api.post('/auth/logout')}finally{sessionStorage.removeItem('opsflow_access');setUser(null)}};
 const updateUser=(nextUser)=>setUser(current=>({...current,...nextUser}));
 return <AuthContext.Provider value={{user,ready,login,logout,updateUser}}>{children}</AuthContext.Provider>}
export const useAuth=()=>useContext(AuthContext);
