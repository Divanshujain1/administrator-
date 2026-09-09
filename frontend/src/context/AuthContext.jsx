import React, { createContext, useContext, useState, useEffect } from 'react';
import { api } from '../services/api';
import { firebaseService } from '../services/firebaseService';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('roxillar_token') || null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const initAuth = async () => {
      const storedToken = localStorage.getItem('roxillar_token');
      const storedUser = localStorage.getItem('roxillar_user');

      if (storedToken && storedUser) {
        try {
          setUser(JSON.parse(storedUser));
          const refreshed = await api.getMe();
          if (refreshed && refreshed.user) {
            setUser(refreshed.user);
            localStorage.setItem('roxillar_user', JSON.stringify(refreshed.user));
          }
        } catch {
          logout();
        }
      }
      setLoading(false);
    };

    initAuth();
  }, []);

  const login = async (email, password) => {
    const data = await api.login(email, password);
    setToken(data.token);
    setUser(data.user);
    localStorage.setItem('roxillar_token', data.token);
    localStorage.setItem('roxillar_user', JSON.stringify(data.user));
    try {
      await firebaseService.syncAuthWithFirebase(email, password, false);
    } catch {}
    return data.user;
  };

  const signup = async (formData) => {
    const data = await api.signup(formData);
    setToken(data.token);
    setUser(data.user);
    localStorage.setItem('roxillar_token', data.token);
    localStorage.setItem('roxillar_user', JSON.stringify(data.user));
    try {
      await firebaseService.syncAuthWithFirebase(formData.email, formData.password, true);
    } catch {}
    return data.user;
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    localStorage.removeItem('roxillar_token');
    localStorage.removeItem('roxillar_user');
  };

  const changePassword = async (currentPassword, newPassword) => {
    return await api.changePassword(currentPassword, newPassword);
  };

  const loginWithGoogle = async () => {
    const googleUser = await firebaseService.signInWithGoogle();
    const data = await api.googleAuth({
      email: googleUser.email,
      name: googleUser.displayName,
      googleUid: googleUser.uid
    });
    setToken(data.token);
    setUser(data.user);
    localStorage.setItem('roxillar_token', data.token);
    localStorage.setItem('roxillar_user', JSON.stringify(data.user));
    return data.user;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        login,
        signup,
        loginWithGoogle,
        logout,
        changePassword,
        isAuthenticated: !!token && !!user
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
