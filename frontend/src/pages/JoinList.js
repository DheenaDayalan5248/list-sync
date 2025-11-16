import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';

const JoinList = () => {
  const { inviteCode } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated, loading: authLoading } = useAuth();
  const [joining, setJoining] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!authLoading) {
      if (!isAuthenticated) {
        navigate(`/login?redirect=/join/${inviteCode}`);
      } else {
        handleJoin();
      }
    }
  }, [isAuthenticated, authLoading, inviteCode]);

  const handleJoin = async () => {
    setJoining(true);
    setError('');

    try {
      const response = await axios.post(`/api/lists/join/${inviteCode}`);
      // Redirect to the list page
      navigate(`/list/${response.data._id}`);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to join list');
      setJoining(false);
    }
  };

  if (authLoading || joining) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Joining list...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center bg-white p-8 rounded-lg shadow-md max-w-md mx-4">
          <p className="text-red-600 mb-4">{error}</p>
          <button
            onClick={() => navigate('/dashboard')}
            className="bg-primary-600 text-white px-4 py-2 rounded-md hover:bg-primary-700"
          >
            Go to Dashboard
          </button>
        </div>
      </div>
    );
  }

  return null;
};

export default JoinList;

