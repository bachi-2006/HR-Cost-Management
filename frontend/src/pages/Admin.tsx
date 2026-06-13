import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import { Users, Briefcase, Plus, Edit2, Check, X } from 'lucide-react';

export default function Admin() {
  const queryClient = useQueryClient();
  const [editingEmpId, setEditingEmpId] = useState<string | null>(null);
  const [editingRate, setEditingRate] = useState('');
  const [editingProjectId, setEditingProjectId] = useState<string | null>(null);
  const [editingBudget, setEditingBudget] = useState('');
  
  // New project form state
  const [newProjectName, setNewProjectName] = useState('');
  const [newProjectBudget, setNewProjectBudget] = useState('');
  const [newProjectDept, setNewProjectDept] = useState('Engineering');

  // Fetch employees
  const { data: employees, isLoading: isEmpLoading } = useQuery({
    queryKey: ['employees'],
    queryFn: api.getEmployees,
  });

  const { data: projects, isLoading: isProjectsLoading } = useQuery({
    queryKey: ['projects'],
    queryFn: () => api.getProjects(),
  });

  // Update employee hourly rate mutation
  const rateMutation = useMutation({
    mutationFn: ({ empId, rate }: { empId: string; rate: number }) => api.updateEmployeeRate(empId, rate),
    onSuccess: () => {
      queryClient.invalidateQueries(); // Refresh everything
      setEditingEmpId(null);
      alert('Billing rate updated! Meeting costs and project totals recalculated in real time.');
    },
    onError: (err) => {
      alert('Failed to update rate: ' + err.message);
    }
  });

  // Create project mutation
  const createProjectMutation = useMutation({
    mutationFn: ({ name, budget, dept }: { name: string; budget: number; dept: string }) => 
      api.createProject(name, budget, dept),
    onSuccess: () => {
      queryClient.invalidateQueries(); // Refresh everything
      setNewProjectName('');
      setNewProjectBudget('');
      alert('New project created successfully!');
    },
    onError: (err) => {
      alert('Failed to create project: ' + err.message);
    }
  });

  const budgetMutation = useMutation({
    mutationFn: ({ projectId, budget }: { projectId: string; budget: number }) => api.updateProjectBudget(projectId, budget),
    onSuccess: () => {
      queryClient.invalidateQueries();
      setEditingProjectId(null);
      alert('Project budget updated! Project costs and risk signals were recalculated.');
    },
    onError: (err) => {
      alert('Failed to update budget: ' + err.message);
    }
  });

  const handleRateSubmit = (empId: string) => {
    const rateVal = parseFloat(editingRate);
    if (isNaN(rateVal) || rateVal <= 0) {
      alert('Please enter a valid positive number');
      return;
    }
    rateMutation.mutate({ empId, rate: rateVal });
  };

  const handleCreateProject = (e: React.FormEvent) => {
    e.preventDefault();
    const budgetVal = parseFloat(newProjectBudget);
    if (!newProjectName || isNaN(budgetVal) || budgetVal <= 0) {
      alert('Please enter a valid project name and budget');
      return;
    }
    createProjectMutation.mutate({
      name: newProjectName,
      budget: budgetVal,
      dept: newProjectDept
    });
  };

  const handleBudgetSubmit = (projectId: string) => {
    const budgetVal = parseFloat(editingBudget);
    if (isNaN(budgetVal) || budgetVal <= 0) {
      alert('Please enter a valid positive budget amount');
      return;
    }
    budgetMutation.mutate({ projectId, budget: budgetVal });
  };

  const fmt = (val: number) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(val);

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-3xl font-extrabold text-white tracking-tight">Admin Control Center</h2>
        <p className="text-sm text-slate-400 font-medium">Configure resource billing rates, initialize projects, and manage attribution engine parameters.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Scaffold new project form */}
        <div className="glass-panel p-6 rounded-3xl h-fit">
          <div className="flex items-center gap-2 mb-6">
            <div className="p-2 bg-indigo-500/10 border border-indigo-500/20 rounded-xl text-indigo-400">
              <Briefcase className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-bold text-white">Create New Project</h3>
          </div>

          <form onSubmit={handleCreateProject} className="space-y-4">
            <div className="space-y-1">
              <label className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Project Name</label>
              <input 
                type="text" 
                placeholder="e.g. Sales Forecasting Engine"
                value={newProjectName}
                onChange={(e) => setNewProjectName(e.target.value)}
                className="w-full bg-slate-900 border border-white/10 rounded-xl px-3 py-2.5 text-xs text-white focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Budget Allocation Limit</label>
              <input 
                type="number" 
                placeholder="e.g. 500000"
                value={newProjectBudget}
                onChange={(e) => setNewProjectBudget(e.target.value)}
                className="w-full bg-slate-900 border border-white/10 rounded-xl px-3 py-2.5 text-xs text-white focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Owning Department</label>
              <select
                value={newProjectDept}
                onChange={(e) => setNewProjectDept(e.target.value)}
                className="w-full bg-slate-900 border border-white/10 rounded-xl px-3 py-2.5 text-xs text-white focus:outline-none focus:border-indigo-500 cursor-pointer"
              >
                <option value="Engineering">Engineering</option>
                <option value="AI/Data Science">AI/Data Science</option>
                <option value="Product">Product</option>
                <option value="HR">HR</option>
                <option value="Management">Management</option>
              </select>
            </div>

            <button 
              type="submit" 
              disabled={createProjectMutation.isPending}
              className="w-full flex items-center justify-center gap-1.5 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white rounded-xl transition-all cursor-pointer shadow-lg shadow-indigo-600/15 disabled:opacity-50"
            >
              <Plus className="w-4 h-4" />
              {createProjectMutation.isPending ? 'Creating...' : 'Initialize Project'}
            </button>
          </form>
        </div>

        {/* Hourly Rates management table */}
        <div className="lg:col-span-2 glass-panel p-6 rounded-3xl">
          <div className="flex items-center gap-2 mb-6">
            <div className="p-2 bg-indigo-500/10 border border-indigo-500/20 rounded-xl text-indigo-400">
              <Users className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-bold text-white">Employee Resource Rates</h3>
          </div>

          {isEmpLoading ? (
            <div className="flex items-center justify-center py-12 text-slate-400">
              <div className="w-6 h-6 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-white/10 text-[10px] text-slate-400 uppercase tracking-wider font-bold">
                    <th className="py-2.5 px-3">Resource</th>
                    <th className="py-2.5 px-3">Department</th>
                    <th className="py-2.5 px-3 text-right">Hourly Billable Rate</th>
                    <th className="py-2.5 px-3 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5 text-xs text-slate-300">
                  {employees?.map((emp) => (
                    <tr key={emp.id} className="hover:bg-white/5 transition-colors">
                      <td className="py-3 px-3">
                        <p className="font-semibold text-white leading-tight">{emp.name}</p>
                        <span className="text-[10px] text-slate-400">{emp.designation}</span>
                      </td>
                      <td className="py-3 px-3 text-slate-400">{emp.department}</td>
                      <td className="py-3 px-3 text-right font-bold text-slate-100">
                        {editingEmpId === emp.id ? (
                          <div className="flex justify-end items-center gap-1.5">
                            <span className="text-slate-400">₹</span>
                            <input
                              type="number"
                              value={editingRate}
                              onChange={(e) => setEditingRate(e.target.value)}
                              className="w-20 bg-slate-900 border border-white/10 rounded-lg px-2 py-1 text-xs text-white text-right focus:outline-none focus:border-indigo-500"
                            />
                          </div>
                        ) : (
                          fmt(emp.hourly_rate) + '/hr'
                        )}
                      </td>
                      <td className="py-3 px-3 text-center">
                        {editingEmpId === emp.id ? (
                          <div className="flex justify-center gap-1">
                            <button
                              onClick={() => handleRateSubmit(emp.id)}
                              className="p-1 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/20 rounded text-emerald-400 cursor-pointer"
                              title="Save Rate"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => setEditingEmpId(null)}
                              className="p-1 bg-white/5 hover:bg-white/10 border border-white/10 rounded text-slate-400 cursor-pointer"
                              title="Cancel"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => {
                              setEditingEmpId(emp.id);
                              setEditingRate(emp.hourly_rate.toString());
                            }}
                            className="p-1.5 bg-white/5 hover:bg-white/10 text-indigo-400 hover:text-indigo-300 border border-white/10 hover:border-white/20 rounded-lg transition-all cursor-pointer inline-flex items-center gap-1"
                          >
                            <Edit2 className="w-3 h-3" />
                            Edit
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <div className="glass-panel p-6 rounded-3xl">
        <div className="flex items-center gap-2 mb-6">
          <div className="p-2 bg-indigo-500/10 border border-indigo-500/20 rounded-xl text-indigo-400">
            <Briefcase className="w-5 h-5" />
          </div>
          <h3 className="text-lg font-bold text-white">Project Budget Registry</h3>
        </div>

        {isProjectsLoading ? (
          <div className="flex items-center justify-center py-12 text-slate-400">
            <div className="w-6 h-6 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/10 text-[10px] text-slate-400 uppercase tracking-wider font-bold">
                  <th className="py-2.5 px-3">Project</th>
                  <th className="py-2.5 px-3">Department</th>
                  <th className="py-2.5 px-3 text-right">Budget</th>
                  <th className="py-2.5 px-3 text-right">Current Cost</th>
                  <th className="py-2.5 px-3 text-center">Status</th>
                  <th className="py-2.5 px-3 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-xs text-slate-300">
                {projects?.map((project) => (
                  <tr key={project.id} className="hover:bg-white/5 transition-colors">
                    <td className="py-3 px-3">
                      <p className="font-semibold text-white leading-tight">{project.name}</p>
                      <span className="text-[10px] text-slate-400">{project.id}</span>
                    </td>
                    <td className="py-3 px-3 text-slate-400">{project.department}</td>
                    <td className="py-3 px-3 text-right font-bold text-slate-100">
                      {editingProjectId === project.id ? (
                        <input
                          type="number"
                          value={editingBudget}
                          onChange={(e) => setEditingBudget(e.target.value)}
                          className="w-28 bg-slate-900 border border-white/10 rounded-lg px-2 py-1 text-xs text-white text-right focus:outline-none focus:border-indigo-500"
                        />
                      ) : (
                        fmt(project.budget)
                      )}
                    </td>
                    <td className="py-3 px-3 text-right font-semibold text-slate-300">{fmt(project.current_cost)}</td>
                    <td className="py-3 px-3 text-center">
                      <span className={`inline-flex px-2 py-0.5 rounded text-[10px] font-bold ${project.status === 'Over Budget' ? 'text-rose-400 bg-rose-500/10' : 'text-emerald-400 bg-emerald-500/10'}`}>
                        {project.status}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-center">
                      {editingProjectId === project.id ? (
                        <div className="flex justify-center gap-1">
                          <button
                            onClick={() => handleBudgetSubmit(project.id)}
                            className="p-1 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/20 rounded text-emerald-400 cursor-pointer"
                            title="Save Budget"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => setEditingProjectId(null)}
                            className="p-1 bg-white/5 hover:bg-white/10 border border-white/10 rounded text-slate-400 cursor-pointer"
                            title="Cancel"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => {
                            setEditingProjectId(project.id);
                            setEditingBudget(project.budget.toString());
                          }}
                          className="p-1.5 bg-white/5 hover:bg-white/10 text-indigo-400 hover:text-indigo-300 border border-white/10 hover:border-white/20 rounded-lg transition-all cursor-pointer inline-flex items-center gap-1"
                        >
                          <Edit2 className="w-3 h-3" />
                          Edit
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
