import { useState } from 'react'
import './App.css'

function App() {
  const [tasks, setTasks] = useState([])
  const [task, setTask] = useState('')
  const [filter, setFilter] = useState('All')

  const addTask = () => {
    if (!task.trim()) return

    setTasks([
      ...tasks,
      { id: Date.now(), title: task, completed: false }
    ])
    setTask('')
  }

  const deleteTask = (id) => {
    setTasks(tasks.filter((t) => t.id !== id))
  }

  const toggleTask = (id) => {
    setTasks(tasks.map((t) =>
        t.id === id ? { ...t, completed: !t.completed } : t
    ))
  }

  const filteredTasks = tasks.filter((t) => {
    if (filter === 'Pending') return !t.completed
    if (filter === 'Completed') return t.completed
    return true
  })

  return (
      <div className="app">
        <aside className="sidebar">
          <h2>TaskFlow</h2>
          <p className="menu-title">MENU</p>

          <button onClick={() => setFilter('All')}>All Tasks</button>
          <button onClick={() => setFilter('Pending')}>Pending</button>
          <button onClick={() => setFilter('Completed')}>Completed</button>
        </aside>

        <main className="main">
          <h1>My Tasks</h1>
          <p>Organize your day and achieve your goals.</p>

          <div className="task-input">
            <input
                value={task}
                onChange={(e) => setTask(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && addTask()}
                placeholder="Enter a new task..."
            />
            <button onClick={addTask}>+ Add Task</button>
          </div>

          <div className="stats">
            <div className="stat-card">
              <h3>Total Tasks</h3>
              <h2>{tasks.length}</h2>
            </div>

            <div className="stat-card">
              <h3>Pending</h3>
              <h2>{tasks.filter(t => !t.completed).length}</h2>
            </div>

            <div className="stat-card">
              <h3>Completed</h3>
              <h2>{tasks.filter(t => t.completed).length}</h2>
            </div>
          </div>

          <section className="task-list">
            <h2>{filter} Tasks</h2>

            {filteredTasks.length === 0 ? (
                <p>No tasks found. Add your first task!</p>
            ) : (
                filteredTasks.map((t) => (
                    <div className="task-item" key={t.id}>
                <span
                    onClick={() => toggleTask(t.id)}
                    className={t.completed ? 'completed' : ''}
                >
                  {t.completed ? '✓' : '○'} {t.title}
                </span>

                      <button onClick={() => deleteTask(t.id)}>
                        Delete
                      </button>
                    </div>
                ))
            )}
          </section>
        </main>
      </div>
  )
}

export default App