import React, { createContext, useState, useEffect } from 'react';
import api from '../utils/axios';

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const userInfo = localStorage.getItem('userInfo');
        if (userInfo) {
            setUser(JSON.parse(userInfo));
        }
        setLoading(false);
    }, []);

    const completeAuth = (data) => {
        setUser(data);
        localStorage.setItem('userInfo', JSON.stringify(data));
        if (data?.token) {
            localStorage.setItem('token', data.token);
        }
        return data;
    };

    const getErrorMessage = (error, fallback) =>
        error.response?.data?.errors?.[0]?.message || error.response?.data?.message || fallback;

    const login = async (email, password) => {
        try {
            const { data } = await api.post('/auth/login', { email, password });
            return completeAuth(data);
        } catch (error) {
            if (error.response?.data?.needsVerification) throw error.response.data;
            throw getErrorMessage(error, 'Login failed');
        }
    };

    const register = async (name, email, password) => {
        try {
            const { data } = await api.post('/auth/register', { name, email, password });
            return data; // Returns { message, email }
        } catch (error) {
            throw getErrorMessage(error, 'Registration failed');
        }
    };

    const verifyOTP = async (email, otp) => {
        try {
            const { data } = await api.post('/auth/verify-otp', { email, otp });
            return completeAuth(data);
        } catch (error) {
            throw getErrorMessage(error, 'OTP verification failed');
        }
    };

    const logout = () => {
        setUser(null);
        localStorage.removeItem('userInfo');
        localStorage.removeItem('token');
    };

    return (
        <AuthContext.Provider value={{ user, setUser, completeAuth, login, register, verifyOTP, logout, loading }}>
            {!loading && children}
        </AuthContext.Provider>
    );
};
