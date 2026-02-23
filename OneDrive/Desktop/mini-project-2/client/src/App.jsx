import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, Link } from 'react-router-dom';
import axios from 'axios';
import { LogOut, FileText, CheckCircle, Clock, AlertCircle } from 'lucide-react';

// Components
const Login = ({ setAuth }) => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');

    const handleLogin = async (e) => {
        e.preventDefault();
        try {
            const res = await axios.post('/api/auth/login', { email, password });
            localStorage.setItem('token', res.data.token);
            localStorage.setItem('user', JSON.stringify(res.data.user));
            setAuth(res.data.user);
        } catch (err) {
            setError(err.response?.data?.message || 'Login failed');
        }
    };

    return (
        <div className="auth-wrapper">
            <div className="auth-card">
                <h1 className="auth-title">Gov e-Approval</h1>
                <p className="auth-subtitle">Secure Login System</p>
                <form onSubmit={handleLogin}>
                    <div className="form-group">
                        <label>Email Address</label>
                        <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
                    </div>
                    <div className="form-group">
                        <label>Password</label>
                        <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
                    </div>
                    {error && <p style={{ color: 'red', marginBottom: '1rem' }}>{error}</p>}
                    <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>Login</button>
                </form>
                <p style={{ marginTop: '1rem', textAlign: 'center' }}>
                    Don't have an account? <Link to="/register">Register here</Link>
                </p>
            </div>
        </div>
    );
};

const Register = () => {
    const [formData, setFormData] = useState({ name: '', email: '', password: '', role: 'citizen' });
    const [message, setMessage] = useState('');

    const handleRegister = async (e) => {
        e.preventDefault();
        try {
            await axios.post('/api/auth/register', formData);
            setMessage('Registration successful! Please login.');
        } catch (err) {
            setMessage(err.response?.data?.message || 'Registration failed');
        }
    };

    return (
        <div className="auth-wrapper">
            <div className="auth-card">
                <h1 className="auth-title">Create Account</h1>
                <p className="auth-subtitle">Join the e-Approval System</p>
                <form onSubmit={handleRegister}>
                    <div className="form-group">
                        <label>Name</label>
                        <input type="text" onChange={(e) => setFormData({ ...formData, name: e.target.value })} required />
                    </div>
                    <div className="form-group">
                        <label>Email</label>
                        <input type="email" onChange={(e) => setFormData({ ...formData, email: e.target.value })} required />
                    </div>
                    <div className="form-group">
                        <label>Password</label>
                        <input type="password" onChange={(e) => setFormData({ ...formData, password: e.target.value })} required />
                    </div>
                    <div className="form-group">
                        <label>Role</label>
                        <select onChange={(e) => setFormData({ ...formData, role: e.target.value })}>
                            <option value="citizen">Citizen</option>
                            {/* Only citizen can register themselves in this demo for simplicity */}
                        </select>
                    </div>
                    <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>Register</button>
                    {message && <p style={{ marginTop: '1rem', textAlign: 'center' }}>{message}</p>}
                </form>
            </div>
        </div>
    );
};

const Dashboard = ({ user, logout }) => {
    const [applications, setApplications] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showApplyMode, setShowApplyMode] = useState(false);
    const [viewHistory, setViewHistory] = useState(false);
    const [remarks, setRemarks] = useState('');

    useEffect(() => {
        fetchApplications();
    }, []);

    const fetchApplications = async () => {
        try {
            const res = await axios.get('/api/applications', {
                headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
            });
            setApplications(res.data);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const isPendingForUser = (app) => {
        if (user.role === 'clerk') return app.status === 'Submitted';
        if (user.role === 'officer') return app.status === 'Under Officer Review';
        if (user.role === 'collector') return app.status === 'Under Collector Review';
        return false;
    };

    const filteredApplications = user.role === 'citizen'
        ? applications
        : (viewHistory
            ? applications
            : applications.filter(isPendingForUser));

    const updateStatus = async (id, newStatus) => {
        try {
            await axios.patch(`/api/applications/${id}/status`,
                { status: newStatus, remarks },
                { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } }
            );
            setRemarks('');
            fetchApplications();
        } catch (err) {
            alert('Failed to update status');
        }
    };

    const getStatusBadge = (status) => {
        switch (status) {
            case 'Approved': return <span className="badge badge-success">Approved</span>;
            case 'Rejected': return <span className="badge badge-danger">Rejected</span>;
            default: return <span className="badge badge-pending">{status}</span>;
        }
    };

    if (loading) return <div>Loading...</div>;

    return (
        <div className="dashboard-container">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
                <div>
                    <h1>Welcome, {user.name}</h1>
                    <p className="text-muted">Role: {user.role.toUpperCase()}</p>
                </div>
                <div style={{ display: 'flex', gap: '1rem' }}>
                    {user.role === 'citizen' && (
                        <button className="btn btn-primary" onClick={() => setShowApplyMode(!showApplyMode)}>
                            {showApplyMode ? 'View History' : 'New Application'}
                        </button>
                    )}
                    {user.role !== 'citizen' && (
                        <button className="btn btn-primary" onClick={() => setViewHistory(!viewHistory)}>
                            {viewHistory ? 'View Pending' : 'View History'}
                        </button>
                    )}
                    <button className="btn btn-danger" onClick={logout}><LogOut size={18} /> Logout</button>
                </div>
            </div>

            <div className="stats-grid">
                <div className="stat-card">
                    <div className="stat-icon"><FileText /></div>
                    <div>
                        <h3>{applications.length}</h3>
                        <p>Total Files</p>
                    </div>
                </div>
                <div className="stat-card">
                    <div className="stat-icon" style={{ background: '#ecfdf5', color: '#10b981' }}><CheckCircle /></div>
                    <div>
                        <h3>{applications.filter(a => a.status === 'Approved').length}</h3>
                        <p>Approved</p>
                    </div>
                </div>
                <div className="stat-card">
                    <div className="stat-icon" style={{ background: '#fffbeb', color: '#f59e0b' }}><Clock /></div>
                    <div>
                        <h3>{applications.filter(a => !['Approved', 'Rejected'].includes(a.status)).length}</h3>
                        <p>Pending</p>
                    </div>
                </div>
            </div>

            {showApplyMode ? (
                <ApplyForm onSuccess={() => { setShowApplyMode(false); fetchApplications(); }} />
            ) : (
                <>
                    <div className="table-wrapper">
                        <h2 style={{ padding: '1rem', borderBottom: '1px solid #eee' }}>
                            {user.role === 'citizen' ? 'My Applications' : (viewHistory ? 'All History' : 'Pending Action')}
                        </h2>
                        <table>
                            <thead>
                                <tr>
                                    <th>ID</th>
                                    <th>Event Name</th>
                                    <th>Applicant</th>
                                    <th>Date</th>
                                    <th>Status</th>
                                    <th>Remarks</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredApplications.map(app => (
                                    <tr key={app.id}>
                                        <td>{app.id}</td>
                                        <td>{app.event_name}</td>
                                        <td>{app.applicant_name}</td>
                                        <td>{app.event_date}</td>
                                        <td>{getStatusBadge(app.status)}</td>
                                        <td>{app.remarks || '-'}</td>
                                        <td>
                                            {app.document_path && (
                                                <a
                                                    href={`http://localhost:5000${app.document_path}`}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="btn"
                                                    style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem', background: '#f1f5f9', color: '#475569', marginBottom: '0.5rem', display: 'inline-flex' }}
                                                >
                                                    View File
                                                </a>
                                            )}
                                            {!viewHistory && user.role === 'clerk' && app.status === 'Submitted' && (
                                                <div style={{ display: 'flex', gap: '0.5rem' }}>
                                                    <input type="text" placeholder="Remarks" style={{ width: '120px' }} onChange={(e) => setRemarks(e.target.value)} />
                                                    <button className="btn btn-primary" style={{ padding: '0.5rem' }} onClick={() => updateStatus(app.id, 'Under Officer Review')}>Forward</button>
                                                    <button className="btn btn-danger" style={{ padding: '0.5rem' }} onClick={() => updateStatus(app.id, 'Rejected')}>Reject</button>
                                                </div>
                                            )}
                                            {!viewHistory && user.role === 'officer' && app.status === 'Under Officer Review' && (
                                                <div style={{ display: 'flex', gap: '0.5rem' }}>
                                                    <input type="text" placeholder="Remarks" style={{ width: '120px' }} onChange={(e) => setRemarks(e.target.value)} />
                                                    <button className="btn btn-primary" style={{ padding: '0.5rem' }} onClick={() => updateStatus(app.id, 'Under Collector Review')}>Forward</button>
                                                    <button className="btn btn-danger" style={{ padding: '0.5rem' }} onClick={() => updateStatus(app.id, 'Rejected')}>Reject</button>
                                                </div>
                                            )}
                                            {!viewHistory && user.role === 'collector' && app.status === 'Under Collector Review' && (
                                                <div style={{ display: 'flex', gap: '0.5rem' }}>
                                                    <input type="text" placeholder="Remarks" style={{ width: '120px' }} onChange={(e) => setRemarks(e.target.value)} />
                                                    <button className="btn btn-primary" style={{ padding: '0.5rem' }} onClick={() => updateStatus(app.id, 'Approved')}>Approve</button>
                                                    <button className="btn btn-danger" style={{ padding: '0.5rem' }} onClick={() => updateStatus(app.id, 'Rejected')}>Reject</button>
                                                </div>
                                            )}
                                            {(viewHistory || (user.role !== 'citizen' && !isPendingForUser(app))) &&
                                                <span className="text-muted">No Pending Action</span>
                                            }
                                        </td>
                                    </tr>
                                ))}
                                {filteredApplications.length === 0 && (
                                    <tr>
                                        <td colSpan="7" style={{ textAlign: 'center', padding: '2rem' }}>No records found.</td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </>
            )}
        </div>
    );
};

const ApplyForm = ({ onSuccess }) => {
    const [formData, setFormData] = useState({ event_name: '', event_date: '', location: '', description: '' });
    const [file, setFile] = useState(null);

    const handleSubmit = async (e) => {
        e.preventDefault();
        const data = new FormData();
        Object.keys(formData).forEach(key => data.append(key, formData[key]));
        if (file) data.append('document', file);

        try {
            await axios.post('/api/applications/submit', data, {
                headers: {
                    'Content-Type': 'multipart/form-data',
                    Authorization: `Bearer ${localStorage.getItem('token')}`
                }
            });
            onSuccess();
        } catch (err) {
            alert('Submission failed');
        }
    };

    return (
        <div className="auth-card" style={{ maxWidth: '800px', margin: '0 auto' }}>
            <h2>Submit Request</h2>
            <form onSubmit={handleSubmit}>
                <div className="stats-grid">
                    <div className="form-group">
                        <label>Event Name</label>
                        <input type="text" onChange={(e) => setFormData({ ...formData, event_name: e.target.value })} required />
                    </div>
                    <div className="form-group">
                        <label>Event Date</label>
                        <input type="date" onChange={(e) => setFormData({ ...formData, event_date: e.target.value })} required />
                    </div>
                </div>
                <div className="form-group">
                    <label>Location</label>
                    <input type="text" onChange={(e) => setFormData({ ...formData, location: e.target.value })} required />
                </div>
                <div className="form-group">
                    <label>Description</label>
                    <textarea rows="4" onChange={(e) => setFormData({ ...formData, description: e.target.value })}></textarea>
                </div>
                <div className="form-group">
                    <label>Upload Document (PDF/Image)</label>
                    <input type="file" onChange={(e) => setFile(e.target.files[0])} />
                </div>
                <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>Submit Application</button>
            </form>
        </div>
    );
};

function App() {
    const [auth, setAuth] = useState(JSON.parse(localStorage.getItem('user')) || null);

    const logout = () => {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        setAuth(null);
    };

    return (
        <Router>
            <div className="app-container">
                <nav className="navbar">
                    <Link to="/" className="logo">Gov e-Approval</Link>
                    {auth && <span>{auth.email} ({auth.role})</span>}
                </nav>

                <Routes>
                    <Route path="/login" element={!auth ? <Login setAuth={setAuth} /> : <Navigate to="/" />} />
                    <Route path="/register" element={!auth ? <Register /> : <Navigate to="/" />} />
                    <Route path="/" element={auth ? <Dashboard user={auth} logout={logout} /> : <Navigate to="/login" />} />
                </Routes>
            </div>
        </Router>
    );
}

export default App;
