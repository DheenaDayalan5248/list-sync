import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';

const ListPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { socket, joinList, leaveList } = useSocket();
  const [list, setList] = useState(null);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [newItemName, setNewItemName] = useState('');
  const [showShareModal, setShowShareModal] = useState(false);
  const [shareEmail, setShareEmail] = useState('');
  const [shareUsername, setShareUsername] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  const [showInviteModal, setShowInviteModal] = useState(false);

  useEffect(() => {
    fetchListData();

    return () => {
      if (socket && id) {
        leaveList(id);
      }
    };
  }, [id]);

  useEffect(() => {
    if (socket && id) {
      joinList(id);

      socket.on('item-added', (data) => {
        setItems(prev => [data.item, ...prev]);
      });

      socket.on('item-checked', (data) => {
        setItems(prev =>
          prev.map(item =>
            item._id === data.item._id ? data.item : item
          )
        );
      });

      socket.on('item-deleted', (data) => {
        setItems(prev => prev.filter(item => item._id !== data.itemId));
      });

      socket.on('list-updated', (data) => {
        setList(data.list);
      });

      return () => {
        socket.off('item-added');
        socket.off('item-checked');
        socket.off('item-deleted');
        socket.off('list-updated');
      };
    }
  }, [socket, id]);

  const fetchListData = async () => {
    try {
      const response = await axios.get(`/api/lists/${id}`);
      setList(response.data.list);
      setItems(response.data.items);
      setError('');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load list');
    } finally {
      setLoading(false);
    }
  };

  const handleAddItem = async (e) => {
    e.preventDefault();
    if (!newItemName.trim()) return;

    try {
      const response = await axios.post(`/api/lists/${id}/items`, {
        name: newItemName
      });
      setItems([response.data, ...items]);
      setNewItemName('');
    } catch (err) {
      setError('Failed to add item');
    }
  };

  const handleToggleItem = async (itemId, currentChecked) => {
    try {
      const response = await axios.put(`/api/lists/${id}/items/${itemId}`, {
        isChecked: !currentChecked
      });
      setItems(items.map(item =>
        item._id === itemId ? response.data : item
      ));
    } catch (err) {
      setError('Failed to update item');
    }
  };

  const handleDeleteItem = async (itemId) => {
    try {
      await axios.delete(`/api/lists/${id}/items/${itemId}`);
      setItems(items.filter(item => item._id !== itemId));
    } catch (err) {
      setError('Failed to delete item');
    }
  };

  const handleShare = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`/api/lists/${id}/share`, {
        email: shareEmail || undefined,
        username: shareUsername || undefined
      });
      setShareEmail('');
      setShareUsername('');
      setShowShareModal(false);
      fetchListData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to share list');
    }
  };

  const fetchInviteCode = async () => {
    try {
      const response = await axios.get(`/api/lists/${id}/invite-code`);
      setInviteCode(response.data.inviteCode);
      setShowInviteModal(true);
    } catch (err) {
      setError('Failed to get invite code');
    }
  };

  const copyInviteLink = () => {
    const link = `${window.location.origin}/join/${inviteCode}`;
    navigator.clipboard.writeText(link);
    alert('Invite link copied to clipboard!');
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  if (!list) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-500 text-lg mb-4">List not found</p>
          <button
            onClick={() => navigate('/dashboard')}
            className="bg-primary-600 text-white px-4 py-2 rounded-md hover:bg-primary-700"
          >
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  const isCreator = list.createdBy._id === user?.id || list.createdBy?._id?.toString() === user?.id?.toString();

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-6">
        <button
          onClick={() => navigate('/dashboard')}
          className="text-primary-600 hover:text-primary-700 mb-4 flex items-center"
        >
          ← Back to Dashboard
        </button>
        <div className="flex justify-between items-center">
          <h1 className="text-3xl font-bold text-gray-900">{list.name}</h1>
          {isCreator && (
            <div className="flex space-x-2">
              <button
                onClick={fetchInviteCode}
                className="bg-primary-600 text-white px-4 py-2 rounded-md hover:bg-primary-700 transition-colors text-sm"
              >
                Get Invite Link
              </button>
              <button
                onClick={() => setShowShareModal(true)}
                className="bg-green-600 text-white px-4 py-2 rounded-md hover:bg-green-700 transition-colors text-sm"
              >
                Share
              </button>
            </div>
          )}
        </div>
        <div className="mt-2 text-sm text-gray-600">
          <p>Created by: {list.createdBy.username}</p>
          {list.sharedWith.length > 0 && (
            <p>Shared with: {list.sharedWith.map(u => u.username).join(', ')}</p>
          )}
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded mb-4">
          {error}
        </div>
      )}

      <form onSubmit={handleAddItem} className="mb-6 bg-white p-4 rounded-lg shadow-md">
        <div className="flex space-x-2">
          <input
            type="text"
            value={newItemName}
            onChange={(e) => setNewItemName(e.target.value)}
            placeholder="Add new item..."
            className="flex-1 px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
          />
          <button
            type="submit"
            className="bg-primary-600 text-white px-6 py-2 rounded-md hover:bg-primary-700 transition-colors"
          >
            Add
          </button>
        </div>
      </form>

      <div className="bg-white rounded-lg shadow-md p-6">
        {items.length === 0 ? (
          <p className="text-gray-500 text-center py-8">No items yet. Add your first item above!</p>
        ) : (
          <ul className="space-y-2">
            {items.map((item) => (
              <li
                key={item._id}
                className="flex items-center space-x-3 p-3 rounded-md hover:bg-gray-50 transition-colors animate-slide-up"
              >
                <input
                  type="checkbox"
                  checked={item.isChecked}
                  onChange={() => handleToggleItem(item._id, item.isChecked)}
                  className="w-5 h-5 text-primary-600 rounded focus:ring-primary-500 cursor-pointer"
                />
                <span
                  className={`flex-1 ${item.isChecked ? 'line-through text-gray-500' : 'text-gray-900'}`}
                >
                  {item.name}
                </span>
                <span className="text-xs text-gray-400">
                  by {item.addedBy.username}
                </span>
                <button
                  onClick={() => handleDeleteItem(item._id)}
                  className="text-red-500 hover:text-red-700 text-sm"
                >
                  Delete
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Share Modal */}
      {showShareModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <h3 className="text-xl font-bold mb-4">Share List</h3>
            <form onSubmit={handleShare}>
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Email or Username
                </label>
                <input
                  type="text"
                  value={shareEmail || shareUsername}
                  onChange={(e) => {
                    if (e.target.value.includes('@')) {
                      setShareEmail(e.target.value);
                      setShareUsername('');
                    } else {
                      setShareUsername(e.target.value);
                      setShareEmail('');
                    }
                  }}
                  placeholder="Enter email or username"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
              </div>
              <div className="flex space-x-2">
                <button
                  type="submit"
                  className="flex-1 bg-primary-600 text-white px-4 py-2 rounded-md hover:bg-primary-700"
                >
                  Share
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowShareModal(false);
                    setShareEmail('');
                    setShareUsername('');
                  }}
                  className="flex-1 bg-gray-200 text-gray-700 px-4 py-2 rounded-md hover:bg-gray-300"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Invite Modal */}
      {showInviteModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <h3 className="text-xl font-bold mb-4">Invite Link</h3>
            <p className="text-sm text-gray-600 mb-4">
              Share this link with others to invite them to this list:
            </p>
            <div className="bg-gray-100 p-3 rounded-md mb-4 break-all text-sm">
              {window.location.origin}/join/{inviteCode}
            </div>
            <div className="flex space-x-2">
              <button
                onClick={copyInviteLink}
                className="flex-1 bg-primary-600 text-white px-4 py-2 rounded-md hover:bg-primary-700"
              >
                Copy Link
              </button>
              <button
                onClick={() => setShowInviteModal(false)}
                className="flex-1 bg-gray-200 text-gray-700 px-4 py-2 rounded-md hover:bg-gray-300"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ListPage;

