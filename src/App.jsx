
import { useState, useEffect } from 'react'
import axios from 'axios'
import './App.css'

const API_URL = "http://localhost:5000/api/tasks";

function App() {
  const [tasks, setTasks] = useState([])
  const [filter, setFilter] = useState('All')
  const [showForm, setShowForm] = useState(false)
  const [loading, setLoading] = useState(true)

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    dueDate: '',
    priority: 'Medium'
  })

  // Load tasks from MongoDB
  const fetchTasks = async () => {
    try {
      const response = await axios.get(API_URL)
      setTasks(response.data)
    } catch (error) {
      console.error('Error loading tasks:', error)
      alert('Tasks load nahi ho sake. Backend check karo.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchTasks()
  }, [])

  // Add task to MongoDB
  const addTask = async (e) => {
    e.preventDefault()

    if (!formData.title.trim()) return

    try {
      const response = await axios.post(API_URL, {
        ...formData,
        dueDate: formData.dueDate || null
      })

      setTasks((prevTasks) => [response.data, ...prevTasks])

      setFormData({
        title: '',
        description: '',
        dueDate: '',
        priority: 'Medium'
      })

      setShowForm(false)
    } catch (error) {
      console.error('Error adding task:', error)
      alert('Task save nahi ho sakya. Please try again.')
    }
  }

  // Delete task from MongoDB
  const deleteTask = async (id) => {
    try {
      await axios.delete(`${API_URL}/${id}`)
      setTasks((prevTasks) => prevTasks.filter((t) => t._id !== id))
    } catch (error) {
      console.error('Error deleting task:', error)
      alert('Task delete nahi ho sakya.')
    }
  }

  // Update task completion in MongoDB
  const toggleTask = async (task) => {
    try {
      const response = await axios.put(`${API_URL}/${task._id}`, {
        completed: !task.completed
      })

      setTasks((prevTasks) =>
          prevTasks.map((t) =>
              t._id === task._id ? response.data : t
          )
      )
    } catch (error) {
      console.error('Error updating task:', error)
      alert('Task status update nahi ho sakya.')
    }
  }

  const filteredTasks = tasks.filter((t) => {
    if (filter === 'Pending') return !t.completed
    if (filter === 'Completed') return t.completed
    return true
  })

  const closeForm = () => {
    setShowForm(false)
    setFormData({
      title: '',
      description: '',
      dueDate: '',
      priority: 'Medium'
    })
  }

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
              className={filter === 'Completed' ? 'active' : ''}
              onClick={() => setFilter('Completed')}
          >
            Completed
          </button>
        </aside>

        <main className="main">
          <div className="page-header">
            <div>
              <h1>My Tasks</h1>
              <p>Organize your day and achieve your goals.</p>
            </div>

            <button
                className="add-main-btn"
                onClick={() => setShowForm(true)}
            >
              + Add Task
            </button>
          </div>

          <div className="stats">
            <div className="stat-card">
              <h3>Total Tasks</h3>
              <h2>{tasks.length}</h2>
            </div>

            <div className="stat-card">
              <h3>Pending</h3>
              <h2>{tasks.filter((t) => !t.completed).length}</h2>
            </div>

            <div className="stat-card">
              <h3>Completed</h3>
              <h2>{tasks.filter((t) => t.completed).length}</h2>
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
                filteredTasks.map((t) => (
                    <div className="task-item" key={t._id}>
                      <div className="task-details">
                  <span
                      onClick={() => toggleTask(t)}
                      className={
                        t.completed
                            ? 'completed task-title'
                            : 'task-title'
                      }
                  >
                    {t.completed ? '✓' : '○'} {t.title}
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

                          <span className={`priority ${t.priority.toLowerCase()}`}>
                      {t.priority}
                    </span>
                        </div>
                      </div>

                      <button
                          className="delete-btn"
                          onClick={() => deleteTask(t._id)}
                      >
                        Delete
                      </button>
                    </div>
                ))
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
                  <h2>Add New Task</h2>
                  <button
                      type="button"
                      className="close-btn"
                      onClick={closeForm}
                  >
                    ×
                  </button>
                </div>

                <form onSubmit={addTask}>
                  <label htmlFor="title">Task Title *</label>
                  <input
                      id="title"
                      type="text"
                      placeholder="Enter task title"
                      value={formData.title}
                      onChange={(e) =>
                          setFormData({ ...formData, title: e.target.value })
                      }
                      required
                  />

                  <label htmlFor="description">Description</label>
                  <textarea
                      id="description"
                      placeholder="Enter task description"
                      value={formData.description}
                      onChange={(e) =>
                          setFormData({ ...formData, description: e.target.value })
                      }
                      rows="3"
                  />

                  <label htmlFor="dueDate">Due Date</label>
                  <input
                      id="dueDate"
                      type="date"
                      value={formData.dueDate}
                      onChange={(e) =>
                          setFormData({ ...formData, dueDate: e.target.value })
                      }
                  />

                  <label htmlFor="priority">Priority</label>
                  <select
                      id="priority"
                      value={formData.priority}
                      onChange={(e) =>
                          setFormData({ ...formData, priority: e.target.value })
                      }
                  >
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                  </select>

                  <div className="form-actions">
                    <button
                        type="button"
                        className="cancel-btn"
                        onClick={closeForm}
                    >
                      Cancel
                    </button>

                    <button type="submit" className="submit-btn">
                      Add Task
                    </button>
                  </div>
                </form>
              </div>
            </div>
        )}
      </div>
  )
}

export default App

