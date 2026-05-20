import { useEffect, useMemo, useState } from 'react';
import { requestWithToken } from '../api';

const Dashboard = ({ user, token }) => {
  const [projects, setProjects] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [dashboard, setDashboard] = useState({ projects: [], tasks: [], overdue: [], statusCounts: {} });
  const [form, setForm] = useState({ projectName: '', projectDescription: '', taskTitle: '', taskProjectId: '', taskDueDate: '', taskAssigneeId: '' });
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const loadData = async () => {
    try {
      const [projectData, taskData, dashboardData] = await Promise.all([
        requestWithToken('/api/projects', token),
        requestWithToken('/api/tasks', token),
        requestWithToken('/api/dashboard', token),
      ]);
      setProjects(projectData);
      setTasks(taskData);
      setDashboard(dashboardData);
      setForm((current) => ({ ...current, taskProjectId: projectData[0]?._id || '' }));
    } catch (err) {
      setError(err.message || 'Unable to load data');
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const projectMembers = useMemo(() => {
    const project = projects.find((p) => p._id === form.taskProjectId);
    if (!project) return [];
    const members = project.members || [];
    const owner = project.owner ? [project.owner] : [];
    const users = [...new Map([...owner, ...members].map((user) => [user._id, user])).values()];
    return users;
  }, [form.taskProjectId, projects]);

  const handleProjectSubmit = async (event) => {
    event.preventDefault();
    if (!form.projectName) return;
    try {
      await requestWithToken('/api/projects', token, {
        method: 'POST',
        body: { name: form.projectName, description: form.projectDescription },
      });
      setMessage('Project created successfully');
      setForm((current) => ({ ...current, projectName: '', projectDescription: '' }));
      loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleTaskSubmit = async (event) => {
    event.preventDefault();
    if (!form.taskTitle || !form.taskProjectId) return;
    try {
      await requestWithToken('/api/tasks', token, {
        method: 'POST',
        body: {
          title: form.taskTitle,
          projectId: form.taskProjectId,
          dueDate: form.taskDueDate || undefined,
          assigneeId: form.taskAssigneeId || undefined,
        },
      });
      setMessage('Task created successfully');
      setForm((current) => ({ ...current, taskTitle: '', taskDueDate: '', taskAssigneeId: '' }));
      loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="dashboard-page">
      <div className="dashboard-top">
        <div>
          <h1>Welcome, {user.name}</h1>
          <p>Role: {user.role}</p>
        </div>
        <div className="stats-grid">
          <div className="stat-card">
            <strong>{dashboard.projects.length}</strong>
            <span>Projects</span>
          </div>
          <div className="stat-card">
            <strong>{dashboard.tasks.length}</strong>
            <span>Tasks</span>
          </div>
          <div className="stat-card">
            <strong>{dashboard.overdue.length}</strong>
            <span>Overdue</span>
          </div>
        </div>
      </div>

      {message && <div className="success-box">{message}</div>}
      {error && <div className="error-box">{error}</div>}

      <section className="card-grid">
        <div className="card">
          <h2>Create project</h2>
          <form onSubmit={handleProjectSubmit}>
            <label>Project name</label>
            <input value={form.projectName} onChange={(e) => setForm({ ...form, projectName: e.target.value })} required />
            <label>Description</label>
            <textarea value={form.projectDescription} onChange={(e) => setForm({ ...form, projectDescription: e.target.value })} />
            <button type="submit">Create</button>
          </form>
        </div>
        <div className="card">
          <h2>Create task</h2>
          <form onSubmit={handleTaskSubmit}>
            <label>Title</label>
            <input value={form.taskTitle} onChange={(e) => setForm({ ...form, taskTitle: e.target.value })} required />
            <label>Project</label>
            <select value={form.taskProjectId} onChange={(e) => setForm({ ...form, taskProjectId: e.target.value })} required>
              <option value="">Select project</option>
              {projects.map((project) => (
                <option key={project._id} value={project._id}>{project.name}</option>
              ))}
            </select>
            <label>Assignee</label>
            <select value={form.taskAssigneeId} onChange={(e) => setForm({ ...form, taskAssigneeId: e.target.value })}>
              <option value="">Unassigned</option>
              {projectMembers.map((member) => (
                <option key={member._id} value={member._id}>{member.name} ({member.email})</option>
              ))}
            </select>
            <label>Due date</label>
            <input type="date" value={form.taskDueDate} onChange={(e) => setForm({ ...form, taskDueDate: e.target.value })} />
            <button type="submit">Create</button>
          </form>
        </div>
      </section>

      <section className="list-section">
        <div className="card-full">
          <h2>Projects</h2>
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Description</th>
                  <th>Owner</th>
                  <th>Members</th>
                </tr>
              </thead>
              <tbody>
                {projects.map((project) => (
                  <tr key={project._id}>
                    <td>{project.name}</td>
                    <td>{project.description || '-'}</td>
                    <td>{project.owner?.name}</td>
                    <td>{project.members?.map((m) => m.name).join(', ') || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section className="list-section">
        <div className="card-full">
          <h2>Tasks</h2>
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Project</th>
                  <th>Assignee</th>
                  <th>Status</th>
                  <th>Due</th>
                </tr>
              </thead>
              <tbody>
                {tasks.map((task) => (
                  <tr key={task._id} className={new Date(task.dueDate) < new Date() && task.status !== 'completed' ? 'overdue' : ''}>
                    <td>{task.title}</td>
                    <td>{task.project?.name}</td>
                    <td>{task.assignee?.name || '-'}</td>
                    <td>{task.status}</td>
                    <td>{task.dueDate ? new Date(task.dueDate).toLocaleDateString() : '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Dashboard;
