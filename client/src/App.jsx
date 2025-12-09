import { useEffect, useState } from "react";
import axios from "axios";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Plus, Edit2, Trash2, Search, Filter, User, Mail, Phone, 
  Loader2, Check, X, RefreshCw, UserPlus, MoreVertical,
  ChevronDown, ChevronUp
} from "lucide-react";
import { useForm } from "react-hook-form";
import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  getFilteredRowModel,
  useReactTable,
} from "@tanstack/react-table";
import * as Dialog from "@radix-ui/react-dialog";
import * as Toast from "@radix-ui/react-toast";

const API_BASE = "http://localhost:5000/api/contacts";

function App() {
  const [contacts, setContacts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [error, setError] = useState("");
  const [isEditing, setIsEditing] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [openDialog, setOpenDialog] = useState(false);
  const [toastOpen, setToastOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState("");

  const { 
    register, 
    handleSubmit: rhfHandleSubmit, 
    reset, 
    formState: { errors },
    setValue 
  } = useForm({
    defaultValues: {
      name: "",
      email: "",
      phone: ""
    }
  });

  // -------- FETCH ALL (READ) ----------
  const fetchContacts = async () => {
    try {
      setInitialLoading(true);
      const res = await axios.get(API_BASE);
      setContacts(res.data);
      setError("");
    } catch (err) {
      console.error(err);
      showToast("Failed to load contacts", "error");
    } finally {
      setInitialLoading(false);
    }
  };

  useEffect(() => {
    fetchContacts();
  }, []);

  // -------- TOAST NOTIFICATIONS ----------
  const showToast = (message, type = "success") => {
    setToastMessage(message);
    setToastOpen(true);
    setTimeout(() => setToastOpen(false), 3000);
  };

  // -------- RESET FORM ----------
  const resetForm = () => {
    reset({
      name: "",
      email: "",
      phone: ""
    });
    setIsEditing(false);
    setEditingId(null);
    setOpenDialog(false);
  };

  // -------- CREATE / UPDATE SUBMIT ----------
  const handleSubmit = async (data) => {
    // Frontend validation
    if (!data.name.trim() || !data.email.trim()) {
      showToast("Name and email are required", "error");
      return;
    }

    setLoading(true);
    try {
      if (isEditing && editingId) {
        // UPDATE (PUT /:id) - Backend: updateContact
        const res = await axios.put(`${API_BASE}/${editingId}`, data);
        setContacts((prev) =>
          prev.map((c) => (c._id === editingId ? res.data : c))
        );
        showToast("Contact updated successfully!", "success");
      } else {
        // CREATE (POST /) - Backend: createContact
        const res = await axios.post(API_BASE, data);
        setContacts((prev) => [res.data, ...prev]);
        showToast("Contact added successfully!", "success");
      }
      resetForm();
    } catch (err) {
      console.error("API Error:", err.response?.data || err.message);
      showToast(
        err.response?.data?.error || "Failed to save contact", 
        "error"
      );
    } finally {
      setLoading(false);
    }
  };

  // -------- EDIT BUTTON ----------
  const handleEdit = (contact) => {
    // Set form values for editing
    setValue("name", contact.name);
    setValue("email", contact.email);
    setValue("phone", contact.phone || "");
    
    setIsEditing(true);
    setEditingId(contact._id);
    setOpenDialog(true);
  };

  // -------- DELETE ----------
  const handleDelete = async (id) => {
    const contactName = contacts.find(c => c._id === id)?.name;
    
    setOpenDialog(false);
    
    const confirmDelete = window.confirm(
      `Are you sure you want to delete "${contactName}"? This action cannot be undone.`
    );
    
    if (!confirmDelete) return;

    try {
      // Backend: deleteContact
      await axios.delete(`${API_BASE}/${id}`);
      setContacts((prev) => prev.filter((c) => c._id !== id));
      showToast("Contact deleted successfully!", "success");
    } catch (err) {
      console.error(err);
      showToast("Failed to delete contact", "error");
    }
  };

  // -------- REACT TABLE CONFIGURATION ----------
  const columnHelper = createColumnHelper();
  
  const columns = [
    columnHelper.accessor("name", {
      header: "Name",
      cell: info => (
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-sky-500 to-purple-600 flex items-center justify-center">
            <User size={16} />
          </div>
          <span className="font-medium">{info.getValue()}</span>
        </div>
      ),
    }),
    columnHelper.accessor("email", {
      header: "Email",
      cell: info => (
        <div className="flex items-center gap-2 text-slate-300">
          <Mail size={14} />
          {info.getValue()}
        </div>
      ),
    }),
    columnHelper.accessor("phone", {
      header: "Phone",
      cell: info => (
        <div className="flex items-center gap-2">
          <Phone size={14} className="text-slate-400" />
          <span className="text-slate-300">{info.getValue() || "-"}</span>
        </div>
      ),
    }),
    columnHelper.accessor("_id", {
      header: "Actions",
      cell: info => (
        <div className="flex gap-2">
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => handleEdit(info.row.original)}
            className="p-2 rounded-lg bg-sky-500/10 border border-sky-500/30 hover:bg-sky-500/20"
          >
            <Edit2 size={16} className="text-sky-300" />
          </motion.button>
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => handleDelete(info.getValue())}
            className="p-2 rounded-lg bg-red-500/10 border border-red-500/30 hover:bg-red-500/20"
          >
            <Trash2 size={16} className="text-red-300" />
          </motion.button>
        </div>
      ),
    }),
  ];

  const table = useReactTable({
    data: contacts,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    state: {
      globalFilter: searchTerm,
    },
    onGlobalFilterChange: setSearchTerm,
  });

  // Animation variants
  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1
      }
    }
  };

  const itemVariants = {
    hidden: { y: 20, opacity: 0 },
    visible: {
      y: 0,
      opacity: 1
    }
  };

  // Open dialog for new contact
  const handleAddNew = () => {
    resetForm(); // Explicitly reset before opening
    setOpenDialog(true);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 to-black text-white">
      {/* Background Effects */}
      <div className="fixed inset-0 bg-grid-white/[0.02] bg-grid -z-10" />
      <div className="fixed inset-0 bg-gradient-to-br from-sky-900/5 via-transparent to-purple-900/5 -z-10" />

      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Header */}
        <motion.header 
          initial={{ y: -20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-gradient-to-br from-sky-500 to-purple-600">
              <UserPlus size={24} />
            </div>
            <div>
              <h1 className="text-3xl font-bold bg-gradient-to-r from-sky-300 to-purple-300 bg-clip-text text-transparent">
                Contact Manager
              </h1>
              <p className="text-sm text-slate-400">
                Fullstack demo · Node.js + MongoDB + React + Tailwind
              </p>
            </div>
          </div>

          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={handleAddNew}
            className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-sky-500 to-purple-600 px-4 py-3 font-medium hover:from-sky-600 hover:to-purple-700 transition-all"
          >
            <Plus size={20} />
            Add Contact
          </motion.button>
        </motion.header>

        {/* Stats Cards */}
        <motion.div 
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8"
        >
          <motion.div 
            variants={itemVariants}
            className="rounded-2xl bg-gradient-to-br from-slate-800/50 to-slate-900/50 border border-slate-700/50 p-6 backdrop-blur-sm"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-400">Total Contacts</p>
                <p className="text-3xl font-bold mt-2">{contacts.length}</p>
              </div>
              <div className="p-3 rounded-full bg-sky-500/10">
                <User size={24} className="text-sky-400" />
              </div>
            </div>
          </motion.div>

          <motion.div 
            variants={itemVariants}
            className="rounded-2xl bg-gradient-to-br from-slate-800/50 to-slate-900/50 border border-slate-700/50 p-6 backdrop-blur-sm"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-400">With Phone</p>
                <p className="text-3xl font-bold mt-2">
                  {contacts.filter(c => c.phone).length}
                </p>
              </div>
              <div className="p-3 rounded-full bg-green-500/10">
                <Phone size={24} className="text-green-400" />
              </div>
            </div>
          </motion.div>

          <motion.div 
            variants={itemVariants}
            className="rounded-2xl bg-gradient-to-br from-slate-800/50 to-slate-900/50 border border-slate-700/50 p-6 backdrop-blur-sm"
          >
            <button
              onClick={fetchContacts}
              disabled={initialLoading}
              className="flex items-center justify-between w-full"
            >
              <div>
                <p className="text-sm text-slate-400">Last Updated</p>
                <p className="text-lg font-bold mt-2">Refresh Now</p>
              </div>
              <div className="p-3 rounded-full bg-purple-500/10">
                {initialLoading ? (
                  <Loader2 size={24} className="animate-spin text-purple-400" />
                ) : (
                  <RefreshCw size={24} className="text-purple-400" />
                )}
              </div>
            </button>
          </motion.div>
        </motion.div>

        {/* Search and Filter Bar */}
        <motion.div 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-6 flex flex-col sm:flex-row gap-4"
        >
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400" size={20} />
            <input
              type="text"
              placeholder="Search contacts..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-3 rounded-xl bg-slate-800/50 border border-slate-700/50 focus:border-sky-500/50 focus:outline-none focus:ring-2 focus:ring-sky-500/20 backdrop-blur-sm"
            />
          </div>
          
          <div className="flex gap-2">
            <button className="px-4 py-3 rounded-xl bg-slate-800/50 border border-slate-700/50 hover:bg-slate-700/50 flex items-center gap-2">
              <Filter size={18} />
              Filter
            </button>
          </div>
        </motion.div>

        {/* Contacts Table */}
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="rounded-2xl bg-gradient-to-br from-slate-800/30 to-slate-900/30 border border-slate-700/30 backdrop-blur-sm overflow-hidden"
        >
          <div className="p-6 border-b border-slate-700/30">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-semibold">All Contacts</h2>
              <span className="text-sm text-slate-400">
                {initialLoading ? "Loading..." : `${contacts.length} contact(s)`}
              </span>
            </div>
          </div>

          <div className="p-6">
            {initialLoading ? (
              <div className="flex flex-col items-center justify-center py-12">
                <Loader2 size={48} className="animate-spin text-sky-400 mb-4" />
                <p className="text-slate-400">Fetching contacts...</p>
              </div>
            ) : contacts.length === 0 ? (
              <div className="text-center py-12">
                <div className="w-16 h-16 rounded-full bg-slate-800/50 border border-slate-700/50 flex items-center justify-center mx-auto mb-4">
                  <UserPlus size={32} className="text-slate-400" />
                </div>
                <p className="text-slate-400 mb-2">No contacts yet</p>
                <p className="text-sm text-slate-500">Add your first contact using the button above</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    {table.getHeaderGroups().map(headerGroup => (
                      <tr key={headerGroup.id} className="border-b border-slate-700/30">
                        {headerGroup.headers.map(header => (
                          <th key={header.id} className="text-left p-4 text-sm font-medium text-slate-400 uppercase tracking-wider">
                            {flexRender(header.column.columnDef.header, header.getContext())}
                          </th>
                        ))}
                      </tr>
                    ))}
                  </thead>
                  <tbody>
                    <AnimatePresence>
                      {table.getRowModel().rows.map((row, index) => (
                        <motion.tr
                          key={row.id}
                          initial={{ opacity: 0, y: 20 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -20 }}
                          transition={{ delay: index * 0.05 }}
                          className="border-b border-slate-800/30 hover:bg-slate-800/20 last:border-none"
                        >
                          {row.getVisibleCells().map(cell => (
                            <td key={cell.id} className="p-4">
                              {flexRender(cell.column.columnDef.cell, cell.getContext())}
                            </td>
                          ))}
                        </motion.tr>
                      ))}
                    </AnimatePresence>
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </motion.div>

        {/* Footer */}
        <motion.footer 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="mt-8 text-center text-sm text-slate-500"
        >
          <p>Built with Node.js, Express, MongoDB, React & Tailwind</p>
        </motion.footer>
      </div>

      {/* Add/Edit Contact Dialog */}
      <Dialog.Root open={openDialog} onOpenChange={(open) => {
        setOpenDialog(open);
        if (!open) resetForm();
      }}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 bg-black/60 backdrop-blur-sm" />
          <Dialog.Content className="fixed top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-full max-w-md">
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="rounded-2xl bg-gradient-to-br from-slate-900 to-black border border-slate-800 p-6"
            >
              <div className="flex items-center justify-between mb-6">
                <Dialog.Title className="text-xl font-bold">
                  {isEditing ? "Edit Contact" : "Add New Contact"}
                </Dialog.Title>
                <Dialog.Close className="p-2 rounded-lg hover:bg-slate-800">
                  <X size={20} />
                </Dialog.Close>
              </div>

              <form onSubmit={rhfHandleSubmit(handleSubmit)} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">
                    Name <span className="text-red-400">*</span>
                  </label>
                  <input
                    {...register("name", { required: "Name is required" })}
                    placeholder="Enter name"
                    className="w-full px-4 py-3 rounded-xl bg-slate-800/50 border border-slate-700 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
                  />
                  {errors.name && (
                    <p className="mt-1 text-sm text-red-400">{errors.name.message}</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">
                    Email <span className="text-red-400">*</span>
                  </label>
                  <input
                    {...register("email", { 
                      required: "Email is required",
                      pattern: {
                        value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
                        message: "Invalid email address"
                      }
                    })}
                    type="email"
                    placeholder="Enter email"
                    className="w-full px-4 py-3 rounded-xl bg-slate-800/50 border border-slate-700 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
                  />
                  {errors.email && (
                    <p className="mt-1 text-sm text-red-400">{errors.email.message}</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">
                    Phone
                  </label>
                  <input
                    {...register("phone")}
                    placeholder="Enter phone (optional)"
                    className="w-full px-4 py-3 rounded-xl bg-slate-800/50 border border-slate-700 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
                  />
                </div>

                <div className="flex gap-3 pt-4">
                  <button
                    type="button"
                    onClick={resetForm}
                    className="flex-1 px-4 py-3 rounded-xl border border-slate-700 hover:bg-slate-800"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={loading}
                    className="flex-1 px-4 py-3 rounded-xl bg-gradient-to-r from-sky-500 to-purple-600 font-medium hover:from-sky-600 hover:to-purple-700 disabled:opacity-50"
                  >
                    {loading ? (
                      <span className="flex items-center justify-center gap-2">
                        <Loader2 size={20} className="animate-spin" />
                        {isEditing ? "Updating..." : "Adding..."}
                      </span>
                    ) : isEditing ? "Update Contact" : "Add Contact"}
                  </button>
                </div>
              </form>
            </motion.div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      {/* Toast Notifications */}
      <Toast.Provider>
        <Toast.Root
          open={toastOpen}
          onOpenChange={setToastOpen}
          className="rounded-xl bg-gradient-to-r from-slate-900 to-black border border-slate-800 p-4 shadow-xl"
        >
          <div className="flex items-center gap-3">
            <div className={`p-2 rounded-full ${toastMessage.includes("Failed") ? 'bg-red-500/10' : 'bg-green-500/10'}`}>
              {toastMessage.includes("Failed") ? (
                <X size={20} className="text-red-400" />
              ) : (
                <Check size={20} className="text-green-400" />
              )}
            </div>
            <div>
              <Toast.Title className="font-medium">
                {toastMessage.includes("Failed") ? "Error" : "Success"}
              </Toast.Title>
              <Toast.Description className="text-sm text-slate-400">
                {toastMessage}
              </Toast.Description>
            </div>
          </div>
        </Toast.Root>
        <Toast.Viewport className="fixed bottom-4 right-4 z-50" />
      </Toast.Provider>
    </div>
  );
}

export default App;