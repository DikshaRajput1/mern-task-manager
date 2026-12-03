
import { useState, useEffect } from 'react';
import axios from 'axios';
import './App.css';

const API_URL = 'http://localhost:5000/api/tasks';
const AUTH_URL = 'http://localhost:5000/api/auth';

const getTaskStatus = (task) => {
  if (task.status) return task.status;
  return task.completed ? 'Completed' : 'Pending';
};

const formatDateForInput = (dateValue) => {
  if (!dateValue) return '';
  const d = new Date(dateValue);
  if (Number.isNaN(d.getTime())) return '';
  return d.toISOString().split('T')[0];
};

// Weather condition descriptions
const getWeatherDescription = (code) => {
  const conditions = {
    0: 'Clear Sky ☀️',
    1: 'Mainly Clear 🌤️',
    2: 'Partly Cloudy ⛅',
    3: 'Overcast ☁️',
    45: 'Fog 🌫️',
    48: 'Rime Fog 🌫️',
    51: 'Light Drizzle 🌦️',
    53: 'Moderate Drizzle 🌦️',
    55: 'Dense Drizzle 🌧️',
    61: 'Slight Rain 🌧️',
    63: 'Moderate Rain 🌧️',
    65: 'Heavy Rain 🌧️',
    71: 'Slight Snow ❄️',
    73: 'Moderate Snow ❄️',
    75: 'Heavy Snow ❄️',
    80: 'Rain Showers 🌦️',
    81: 'Moderate Showers 🌧️',
    82: 'Heavy Showers 🌧️',
    95: 'Thunderstorm ⛈️',
    96: 'Thunderstorm with Hail ⛈️',
    99: 'Heavy Thunderstorm ⛈️'
  };

  return conditions[code] || 'Unknown Weather';
};

function App() {
  const [tasks, setTasks] = useState([]);
  const [filter, setFilter] = useState('All');
  const [showForm, setShowForm] = useState(false);
  const [editingTaskId, setEditingTaskId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const [user, setUser] = useState(null);
  const [token, setToken] = useState(
      localStorage.getItem('token') || ''
  );

  const [authMode, setAuthMode] = useState('login');
  const [authData, setAuthData] = useState({
    name: '',
    email: '',
    password: ''
  });
  const [authError, setAuthError] = useState('');

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    dueDate: '',
    priority: 'Medium',
    status: 'Pending'
  });

  // WEATHER STATES
  const [city, setCity] = useState('Helsinki');
  const [weather, setWeather] = useState(null);
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [weatherError, setWeatherError] = useState('');

  // JWT Authorization header
  const authConfig = {
    headers: {
      Authorization: `Bearer ${token}`
    }
  };

  // WEATHER INTEGRATION
  const fetchWeather = async (cityName = city) => {
    if (!cityName.trim()) {
      setWeatherError('Please enter a city name.');
      return;
    }

    try {
      setWeatherLoading(true);
      setWeatherError('');
      setWeather(null);

      // Get city coordinates
      const geoResponse = await axios.get(
          'https://geocoding-api.open-meteo.com/v1/search',
          {
            params: {
              name: cityName,
              count: 1,
              language: 'en',
              format: 'json'
            }
          }
      );

      const location = geoResponse.data.results?.[0];

      if (!location) {
        setWeatherError('City not found. Please try another city.');
        return;
      }

      // Get current weather
      const weatherResponse = await axios.get(
          'https://api.open-meteo.com/v1/forecast',
          {
            params: {
              latitude: location.latitude,
              longitude: location.longitude,
              current: [
                'temperature_2m',
                'relative_humidity_2m',
                'apparent_temperature',
                'weather_code',
                'wind_speed_10m'
              ].join(','),
              timezone: 'auto'
            }
          }
      );

      setWeather({
        city: location.name,
        country: location.country,
        temperature: weatherResponse.data.current.temperature_2m,
        feelsLike: weatherResponse.data.current.apparent_temperature,
        humidity: weatherResponse.data.current.relative_humidity_2m,
        windSpeed: weatherResponse.data.current.wind_speed_10m,
        condition: getWeatherDescription(
            weatherResponse.data.current.weather_code
        )
      });

    } catch (error) {
      console.error('Weather error:', error);
      setWeatherError(
          'Unable to load weather. Please try again.'
      );
    } finally {
      setWeatherLoading(false);
    }
  };

  // Register and Login
  const handleAuth = async (e) => {
    e.preventDefault();
    setAuthError('');

    try {
      const endpoint = authMode === 'register'
          ? `${AUTH_URL}/register`
          : `${AUTH_URL}/login`;

      const payload = authMode === 'register'
          ? authData
          : {
            email: authData.email,
            password: authData.password
          };

      const response = await axios.post(endpoint, payload);

      if (authMode === 'register') {
        alert('Registration successful! Please login.');
        setAuthMode('login');
        return;
      }

      localStorage.setItem('token', response.data.token);
      setToken(response.data.token);
      setUser(response.data.user);

    } catch (error) {
      setAuthError(
          error.response?.data?.message || 'Something went wrong'
      );
    }
  };


  // Fetch tasks
  const fetchTasks = async () => {
    const savedToken = localStorage.getItem('token');

    if (!savedToken) {
      setTasks([]);
      setLoading(false);
      return;
    }

    try {
      setErrorMsg('');

      const response = await axios.get(API_URL, {
        headers: {
          Authorization: `Bearer ${savedToken}`
        }
      });

      setTasks(response.data);
    } catch (error) {
      console.error('Error loading tasks:', error);
      setErrorMsg(
          error.response?.data?.message || 'Unable to load tasks.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setLoading(true);
    fetchTasks();

    if (token) {
      fetchWeather('Helsinki');
    }
  }, [token]);

  // Close task form
  const closeForm = () => {
    setShowForm(false);
    setEditingTaskId(null);
    setFormData({
      title: '',
      description: '',
      dueDate: '',
      priority: 'Medium',
      status: 'Pending'
    });
  };

  // Add or Update task
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.title.trim()) {
      alert('Task title zaroori hai.');
      return;
    }

    const payload = {
      title: formData.title.trim(),
      description: formData.description.trim(),
      dueDate: formData.dueDate || null,
      priority: formData.priority,
      status: formData.status,
      completed: formData.status === 'Completed'
    };

    try {
      setErrorMsg('');

      if (editingTaskId) {
        const response = await axios.put(
            `${API_URL}/${editingTaskId}`,
            payload,
            authConfig
        );

        setTasks((prevTasks) =>
            prevTasks.map((t) =>
                t._id === editingTaskId ? response.data : t
            )
        );
      } else {
        const response = await axios.post(
            API_URL,
            payload,
            authConfig
        );

        setTasks((prevTasks) => [response.data, ...prevTasks]);
      }

      closeForm();

    } catch (error) {
      console.error('Error saving task:', error);
      alert(
          error.response?.data?.message || 'Task save nahi ho sakya.'
      );
    }
  };

  // Edit task
  const startEditTask = (task) => {
    setEditingTaskId(task._id);

    setFormData({
      title: task.title || '',
      description: task.description || '',
      dueDate: formatDateForInput(task.dueDate),
      priority: task.priority || 'Medium',
      status: getTaskStatus(task)
    });

    setShowForm(true);
  };

  // Delete task
  const deleteTask = async (task) => {
    const confirmed = window.confirm(
        `Kya aap waqai "${task.title}" task delete karna chahte hain?`
    );

    if (!confirmed) return;

    try {
      setErrorMsg('');

      await axios.delete(
          `${API_URL}/${task._id}`,
          authConfig
      );

      setTasks((prevTasks) =>
          prevTasks.filter((t) => t._id !== task._id)
      );

    } catch (error) {
      console.error('Error deleting task:', error);
      alert('Task delete nahi ho sakya.');
    }
  };

  // Change task status
  const cycleStatus = async (task) => {
    const current = getTaskStatus(task);

    const nextStatus =
        current === 'Pending'
            ? 'In Progress'
            : current === 'In Progress'
                ? 'Completed'
                : 'Pending';

    try {
      setErrorMsg('');

      const response = await axios.put(
          `${API_URL}/${task._id}`,
          {
            status: nextStatus,
            completed: nextStatus === 'Completed'
          },
          authConfig
      );

      setTasks((prevTasks) =>
          prevTasks.map((t) =>
              t._id === task._id ? response.data : t
          )
      );

    } catch (error) {
      console.error('Error updating task status:', error);
      alert('Task status update nahi ho sakya.');
    }
  };

  // Logout
  const logout = () => {
    localStorage.removeItem('token');
    setToken('');
    setUser(null);
    setTasks([]);
    setWeather(null);
    setLoading(false);
    setErrorMsg('');
  };

  // Filter tasks
  const filteredTasks = tasks.filter((t) => {
    const st = getTaskStatus(t);

    if (filter === 'Pending') return st === 'Pending';
    if (filter === 'In Progress') return st === 'In Progress';
    if (filter === 'Completed') return st === 'Completed';

    return true;
  });

  const pendingCount = tasks.filter(
      (t) => getTaskStatus(t) === 'Pending'
  ).length;

  const inProgressCount = tasks.filter(
      (t) => getTaskStatus(t) === 'In Progress'
  ).length;

  const completedCount = tasks.filter(
      (t) => getTaskStatus(t) === 'Completed'
  ).length;

  // Login and Register screen
  if (!token) {
    return (
        <div className="auth-container">
          <form className="auth-form" onSubmit={handleAuth}>
            <h2>{authMode === 'login' ? 'Login' : 'Register'}</h2>

            {authMode === 'register' && (
                <input
                    type="text"
                    placeholder="Full Name"
                    value={authData.name}
                    onChange={(e) =>
                        setAuthData({ ...authData, name: e.target.value })
                    }
                    required
                />
            )}

            <input
                type="email"
                placeholder="Email"
                value={authData.email}
                onChange={(e) =>
                    setAuthData({ ...authData, email: e.target.value })
                }
                required
            />

            <input
                type="password"
                placeholder="Password"
                value={authData.password}
                onChange={(e) =>
                    setAuthData({ ...authData, password: e.target.value })
                }
                required
            />

            {authError && <p className="error">{authError}</p>}

            <button type="submit">
              {authMode === 'login' ? 'Login' : 'Register'}
            </button>

            <p>
              {authMode === 'login'
                  ? "Don't have an account?"
                  : 'Already have an account?'}

              <button
                  type="button"
                  onClick={() => {
                    setAuthMode(
                        authMode === 'login' ? 'register' : 'login'
                    );
                    setAuthError('');
                  }}
              >
                {authMode === 'login' ? 'Register' : 'Login'}
              </button>
            </p>
          </form>
        </div>
    );
  }

  // Main Task Manager
  return (
      <div className="app">
        <aside className="sidebar">
          <h2>TaskFlow</h2>
          <p className="menu-title">MENU</p>

          <button
              className={filter === 'All' ? 'active' : ''}
              onClick={() => setFilter('All')}
          >
            All Tasks
          </button>

          <button
              className={filter === 'Pending' ? 'active' : ''}
              onClick={() => setFilter('Pending')}
          >
            Pending
          </button>

          <button
              className={filter === 'In Progress' ? 'active' : ''}
              onClick={() => setFilter('In Progress')}
          >
            In Progress
          </button>

          <button
              className={filter === 'Completed' ? 'active' : ''}
              onClick={() => setFilter('Completed')}
          >
            Completed
          </button>

          <button onClick={logout}>
            Logout
          </button>
        </aside>

        <main className="main">
          <div className="page-header">
            <div>
              <h1>My Tasks</h1>
              <p>Organize your day and achieve your goals.</p>
              {user && <p>Welcome, {user.name}</p>}
            </div>

            <button
                className="add-main-btn"
                onClick={() => {
                  setEditingTaskId(null);
                  setFormData({
                    title: '',
                    description: '',
                    dueDate: '',
                    priority: 'Medium',
                    status: 'Pending'
                  });
                  setShowForm(true);
                }}
            >
              + Add Task
            </button>
          </div>

          {errorMsg && (
              <p className="empty-message">{errorMsg}</p>
          )}

          {/* WEATHER SECTION */}
          <section className="weather-section">
            <h2>🌤️ Weather Information</h2>

            <form
                className="weather-search"
                onSubmit={(e) => {
                  e.preventDefault();
                  fetchWeather(city);
                }}
            >
              <input
                  type="text"
                  placeholder="Enter city name"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
              />

              <button type="submit" disabled={weatherLoading}>
                {weatherLoading ? 'Loading...' : 'Check Weather'}
              </button>
            </form>

            {weatherLoading && (
                <p>Loading weather information...</p>
            )}

            {weatherError && (
                <p className="error">{weatherError}</p>
            )}

            {weather && (
                <div className="weather-card">
                  <h3>
                    {weather.city}, {weather.country}
                  </h3>

                  <h1>{weather.temperature}°C</h1>

                  <h3>{weather.condition}</h3>

                  <div className="weather-details">
                    <p>
                      <strong>Feels Like:</strong> {weather.feelsLike}°C
                    </p>

                    <p>
                      <strong>Humidity:</strong> {weather.humidity}%
                    </p>

                    <p>
                      <strong>Wind Speed:</strong> {weather.windSpeed} km/h
                    </p>
                  </div>
                </div>
            )}
          </section>

          <div className="stats">
            <div className="stat-card">
              <h3>Total Tasks</h3>
              <h2>{tasks.length}</h2>
            </div>

            <div className="stat-card">
              <h3>Pending</h3>
              <h2>{pendingCount}</h2>
            </div>

            <div className="stat-card">
              <h3>In Progress</h3>
              <h2>{inProgressCount}</h2>
            </div>

            <div className="stat-card">
              <h3>Completed</h3>
              <h2>{completedCount}</h2>
            </div>
          </div>

          <section className="task-list">
            <h2>{filter} Tasks</h2>

            {loading ? (
                <p className="empty-message">Loading tasks...</p>
            ) : filteredTasks.length === 0 ? (
                <p className="empty-message">
                  No tasks found. Add your first task!
                </p>
            ) : (
                filteredTasks.map((t) => {
                  const status = getTaskStatus(t);

                  return (
                      <div className="task-item" key={t._id}>
                        <div className="task-details">
                    <span
                        onClick={() => cycleStatus(t)}
                        title="Click to change status"
                        className={
                          status === 'Completed'
                              ? 'completed task-title'
                              : 'task-title'
                        }
                    >
                      {status === 'Completed'
                          ? '✓'
                          : status === 'In Progress'
                              ? '◐'
                              : '○'}{' '}
                      {t.title}
                    </span>

                          {t.description && (
                              <p className="task-description">
                                {t.description}
                              </p>
                          )}

                          <div className="task-meta">
                            {t.dueDate && (
                                <span>
                          Due: {new Date(t.dueDate).toLocaleDateString()}
                        </span>
                            )}

                            <span>Status: {status}</span>

                            <span className={`priority ${(t.priority || 'Medium').toLowerCase()}`}>
                        {t.priority}
                      </span>
                          </div>
                        </div>

                        <div className="task-actions">
                          <button
                              type="button"
                              className="edit-btn"
                              onClick={() => startEditTask(t)}
                          >
                            Edit
                          </button>

                          <button
                              type="button"
                              className="delete-btn"
                              onClick={() => deleteTask(t)}
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                  );
                })
            )}
          </section>
        </main>

        {showForm && (
            <div className="modal-overlay" onClick={closeForm}>
              <div
                  className="modal"
                  onClick={(e) => e.stopPropagation()}
              >
                <div className="modal-header">
                  <h2>
                    {editingTaskId ? 'Edit Task' : 'Add New Task'}
                  </h2>

                  <button
                      type="button"
                      className="close-btn"
                      onClick={closeForm}
                  >
                    ×
                  </button>
                </div>

                <form onSubmit={handleSubmit}>
                  <label htmlFor="title">Task Title *</label>
                  <input
                      id="title"
                      type="text"
                      placeholder="Enter task title"
                      value={formData.title}
                      onChange={(e) =>
                          setFormData({
                            ...formData,
                            title: e.target.value
                          })
                      }
                      required
                  />

                  <label htmlFor="description">Description</label>
                  <textarea
                      id="description"
                      placeholder="Enter task description"
                      value={formData.description}
                      onChange={(e) =>
                          setFormData({
                            ...formData,
                            description: e.target.value
                          })
                      }
                      rows="3"
                  />

                  <label htmlFor="dueDate">Due Date</label>
                  <input
                      id="dueDate"
                      type="date"
                      value={formData.dueDate}
                      onChange={(e) =>
                          setFormData({
                            ...formData,
                            dueDate: e.target.value
                          })
                      }
                  />

                  <label htmlFor="priority">Priority</label>
                  <select
                      id="priority"
                      value={formData.priority}
                      onChange={(e) =>
                          setFormData({
                            ...formData,
                            priority: e.target.value
                          })
                      }
                  >
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                  </select>

                  <label htmlFor="status">Status</label>
                  <select
                      id="status"
                      value={formData.status}
                      onChange={(e) =>
                          setFormData({
                            ...formData,
                            status: e.target.value
                          })
                      }
                  >
                    <option value="Pending">Pending</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Completed">Completed</option>
                  </select>

                  <div className="form-actions">
                    <button
                        type="button"
                        className="cancel-btn"
                        onClick={closeForm}
                    >
                      Cancel
                    </button>

                    <button
                        type="submit"
                        className="submit-btn"
                    >
                      {editingTaskId ? 'Save Changes' : 'Add Task'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
        )}
      </div>
  );
}

export default App;
