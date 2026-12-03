
import React, { useEffect, useRef, useState } from "react";

import {
    Plus,
    MoreVertical,
    FolderKanban,
    Bell,
    PauseCircle,
    PlayCircle,
    Clock3,
    CheckCircle2
} from "lucide-react";

import { Link, useNavigate } from "react-router-dom";
import api from "../../services/api";
import "./projects.css";

import CommonSearch from "../../components/Common/Common.jsx";

import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";


const initialProjectForm = {
    project_name: "",
    project_type: "Internal",
    client: "",
    start_date: "",
    end_date: "",
    project_manager: "",
    sprint_duration: "",
    description: ""
};


const Projects = () => {

    // STATES
    const [showForm, setShowForm] = useState(false);

    const [users, setUsers] = useState([]);
    const [projects, setProjects] = useState([]);
    const [clients, setClients] = useState([]);

    const [notifications, setNotifications] = useState([]);
    const notificationRef = useRef(null);
    const [showNotifications, setShowNotifications] = useState(false);

    const [search, setSearch] = useState("");
    const [openAction, setOpenAction] = useState(null);

    const [editingProject, setEditingProject] = useState(null);

    const [currentPage, setCurrentPage] = useState(1);

    const [projectForm, setProjectForm] = useState(initialProjectForm);

    const [formError, setFormError] = useState("");

    const navigate = useNavigate();

    const projectsPerPage = 5;


    // UNREAD NOTIFICATIONS
    const unreadCount = notifications.filter(
        (notification) => !notification.is_read
    ).length;


    // TODAY'S DATE
    const today = new Date();

    today.setHours(0, 0, 0, 0);


    // PROJECT SUMMARY COUNTS
    const totalProjectCount = projects.length;

    const upcomingProjects = projects.filter(
        (project) => project.status === "Planning"
    ).length;

    const ongoingProjects = projects.filter(
        (project) => project.status === "In Progress"
    ).length;

    const completedProjects = projects.filter(
        (project) => project.status === "Completed"
    ).length;

    const onHoldProjects = projects.filter(
        (project) => project.status === "On Hold"
    ).length;


    // HANDLE FORM CHANGE
    const handleChange = (e) => {

        const { name, value } = e.target;

        setProjectForm((prev) => ({
            ...prev,
            [name]: value,

            ...(name === "project_type" && value === "Internal"
                ? { client: "" }
                : {})
        }));

    };


    // FETCH PROJECTS
    const fetchProjects = async () => {

        try {

            const response = await api.get("projects/");

            const data = Array.isArray(response.data)
                ? response.data
                : response.data.results || [];

            setProjects([...data].reverse());

        } catch (error) {

            console.error(
                "Error fetching projects:",
                error.response?.data || error
            );

            toast.error("Unable to fetch projects.");

        }

    };


    // FETCH USERS
    const fetchUsers = async () => {

        try {

            const response = await api.get("users/");

            const data = Array.isArray(response.data)
                ? response.data
                : response.data.results || [];

            setUsers(data);

        } catch (error) {

            console.error(
                "Error fetching users:",
                error.response?.data || error
            );

        }

    };


    // FETCH CLIENTS
    const fetchClients = async () => {

        try {

            const response = await api.get("clients/");

            const data = Array.isArray(response.data)
                ? response.data
                : response.data.results || [];

            setClients(data);

        } catch (error) {

            console.error(
                "Error fetching clients:",
                error.response?.data || error
            );

        }

    };


    // FETCH NOTIFICATIONS
    const fetchNotifications = async () => {

        try {

            const response = await api.get("projects/notifications/");

            const data = response.data;

            const notificationList = Array.isArray(data)
                ? data
                : data.results || [];

            setNotifications(
                [...notificationList].sort(
                    (a, b) =>
                        new Date(b.created_at) -
                        new Date(a.created_at)
                )
            );

        } catch (error) {

            console.error(
                "Error fetching notifications:",
                error.response?.data || error
            );

        }

    };


    // INITIAL API CALLS
    useEffect(() => {

        fetchProjects();
        fetchUsers();
        fetchClients();
        fetchNotifications();

        const interval = setInterval(() => {
            fetchNotifications();
        }, 30000);

        return () => clearInterval(interval);

    }, []);

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (
                notificationRef.current &&
                !notificationRef.current.contains(event.target)
            ) {
                setShowNotifications(false);
            }
        };

        document.addEventListener("mousedown", handleClickOutside);

        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
        };
    }, []);


    // RESET PAGE WHEN SEARCH CHANGES
    useEffect(() => {

        setCurrentPage(1);

    }, [search]);


    // PREVENT INVALID PAGE
    const filteredProjects = projects.filter((project) => {

        return [
            project.project_name,
            project.status,
            project.description,
            project.client_name
        ].some((value) =>
            String(value || "")
                .toLowerCase()
                .includes(search.trim().toLowerCase())
        );

    });

    const totalProjects = filteredProjects.length;

    const totalPages = Math.ceil(
        totalProjects / projectsPerPage
    );

    useEffect(() => {

        if (totalPages > 0 && currentPage > totalPages) {
            setCurrentPage(totalPages);
        }

    }, [currentPage, totalPages]);


    // PAGINATION
    const startIndex = (currentPage - 1) * projectsPerPage;

    const endIndex = startIndex + projectsPerPage;

    const currentProjects = filteredProjects.slice(
        startIndex,
        endIndex
    );


    // RESET FORM
    const resetProjectForm = () => {

        setProjectForm(initialProjectForm);

        setEditingProject(null);

        setFormError("");

        setOpenAction(null);

    };


    // OPEN ADD PROJECT FORM
    const handleAddProject = () => {

        resetProjectForm();

        setShowForm(true);

    };


    // CLOSE PROJECT FORM
    const handleCloseForm = () => {

        setShowForm(false);

        resetProjectForm();

    };


    // CREATE / UPDATE PROJECT
    const handleCreateProject = async () => {

        setFormError("");

        const projectName = projectForm.project_name.trim();

        // PROJECT NAME VALIDATION
        if (!projectName) {

            setFormError("Project name is required.");

            return;

        }
        // CLIENT VALIDATION
        if (
            projectForm.project_type === "Client" &&
            !projectForm.client
        ) {

            setFormError("Please select a client.");

            return;

        }


        // START DATE VALIDATION
        if (!projectForm.start_date) {

            setFormError("Start date is required.");

            return;

        }


        // END DATE VALIDATION
        if (!projectForm.end_date) {

            setFormError("End date is required.");

            return;

        }


        // DATE VALIDATION
        if (projectForm.end_date <= projectForm.start_date) {

            setFormError(
                "End date must be after the start date."
            );

            return;

        }


        // PROJECT MANAGER VALIDATION
        if (!projectForm.project_manager) {

            setFormError("Project Manager is required.");

            return;

        }


        // SPRINT DURATION VALIDATION
        if (
            !projectForm.sprint_duration ||
            Number(projectForm.sprint_duration) <= 0
        ) {

            setFormError(
                "Please enter a valid sprint duration."
            );

            return;

        }


        try {

            const isEditing = Boolean(editingProject);

            const payload = {
                ...projectForm,
                project_name: projectName,
                sprint_duration: Number(projectForm.sprint_duration),
                client:
                    projectForm.project_type === "Client"
                        ? projectForm.client
                        : null
            };


            if (isEditing) {

                await api.put(
                    `projects/${editingProject.id}/`,
                    payload
                );

                toast.success(
                    "Project updated successfully!"
                );

            } else {

                await api.post(
                    "projects/",
                    payload
                );

                toast.success(
                    "Project created successfully!"
                );

            }


            await fetchProjects();

            setShowForm(false);

            resetProjectForm();

        } catch (error) {

            console.error(
                "Project save error:",
                error.response?.data || error
            );

            const backendError = error.response?.data;

            if (backendError?.project_name) {

                setFormError(
                    Array.isArray(backendError.project_name)
                        ? backendError.project_name[0]
                        : backendError.project_name
                );

            } else if (backendError?.detail) {

                setFormError(backendError.detail);

            } else if (backendError?.sprint_duration) {

                setFormError(
                    backendError.sprint_duration[0]
                );

            } else if (backendError?.client) {

                setFormError(
                    Array.isArray(backendError.client)
                        ? backendError.client[0]
                        : backendError.client
                );

            } else {

                setFormError(
                    "Unable to save project. Please try again."
                );

            }

        }

    };


    // EDIT PROJECT
    const handleEditProject = (project) => {

        setFormError("");

        setProjectForm({

            project_name: project.project_name || "",

            project_type: project.project_type || "Internal",

            client:
                project.client?.id ||
                project.client ||
                "",

            start_date: project.start_date || "",

            end_date: project.end_date || "",

            project_manager:
                project.project_manager?.id ||
                project.project_manager_id ||
                project.project_manager ||
                "",

            sprint_duration:
                project.sprint_duration ?? "",

            description: project.description || ""

        });

        setEditingProject(project);

        setShowForm(true);

    };


    // DELETE PROJECT
    const handleDeleteProject = async (id) => {

        const confirmed = window.confirm(
            "Are you sure you want to delete this project?"
        );

        if (!confirmed) {
            return;
        }

        try {

            await api.delete(`projects/${id}/`);

            toast.success(
                "Project deleted successfully!"
            );

            await fetchProjects();

        } catch (error) {

            console.error(
                "Delete project error:",
                error.response?.data || error
            );

            toast.error(
                "Failed to delete project."
            );

        }

    };


    // MARK NOTIFICATION AS READ
    const markAsRead = async (notificationId) => {

        try {

            await api.put(
                `projects/notifications/${notificationId}/read/`,
                { is_read: true }
            );

            setNotifications((prev) =>
                prev.map((notification) =>
                    notification.id === notificationId
                        ? {
                            ...notification,
                            is_read: true
                        }
                        : notification
                )
            );

        } catch (error) {

            console.error(
                "Error marking notification as read:",
                error.response?.data || error
            );

        }

    };


    return (

        <div
            className={`projects-page ${
                showForm ? "form-open" : ""
            }`}
        >

            {/* PAGE HEADER */}

            <div className="projects-header">

                <div className="projects-top-header">

                    <div className="page-title-wrapper">

                        <FolderKanban
                            size={27}
                            className="page-title-icon"
                        />

                        <h1>Project Management</h1>

                    </div>


                    {/* SEARCH */}

                    <div className="projects-header-search">

                        <CommonSearch
                            search={search}
                            setSearch={setSearch}
                            placeholder="Search projects..."
                        />

                    </div>


                    {/* ADD PROJECT */}

                    <button
                        type="button"
                        className="add-project-btn"
                        onClick={handleAddProject}
                    >
                        <Plus size={18} />
                        Add Project
                    </button>

                </div>


                {/* HEADER ACTIONS */}

                <div className="project-header-actions">

                    {/* NOTIFICATIONS */}

                    <div
                        className="notification-wrapper"
                        ref={notificationRef}
                    >

                        <button
                            type="button"
                            className="header-icon-btn"
                            title="Notifications"
                            onClick={() =>
                                setShowNotifications(
                                    !showNotifications
                                )
                            }
                        >

                            <Bell size={19} />

                            {unreadCount > 0 && (

                                <span className="notification-badge">

                                    {unreadCount > 99
                                        ? "99+"
                                        : unreadCount}

                                </span>

                            )}

                        </button>


                        {showNotifications && (

                            <div className="notification-dropdown">

                                <div className="notification-header">

                                    <h3>Notifications</h3>

                                    <span className="notification-unread-count">
                                        {unreadCount} unread
                                    </span>

                                </div>


                                {notifications.length === 0 ? (

                                    <div className="no-notifications">
                                        No notifications
                                    </div>

                                ) : (

                                    notifications.map((notification) => (

                                        <div
                                            key={notification.id}
                                            className={`notification-item ${
                                                !notification.is_read
                                                    ? "unread"
                                                    : ""
                                            }`}
                                            onClick={() =>
                                                !notification.is_read &&
                                                markAsRead(notification.id)
                                            }
                                        >

                                            <div className="notification-content">

                                                <p className="notification-message">
                                                    {notification.message}
                                                </p>

                                                <div className="notification-time">

                                                    {new Date(
                                                        notification.created_at
                                                    ).toLocaleString()}

                                                </div>

                                            </div>


                                            {!notification.is_read && (

                                                <span className="unread-indicator"></span>

                                            )}

                                        </div>

                                    ))

                                )}

                            </div>

                        )}

                    </div>

                </div>

            </div>


            {/* PROJECT SUMMARY CARDS */}

            <div className="project-summary-cards">


                {/* TOTAL PROJECTS */}

                <div className="summary-card">

                    <div className="summary-icon total-icon">
                        <FolderKanban size={22} />
                    </div>

                    <div className="summary-content">

                        <span>Total Projects</span>

                        <strong>{totalProjectCount}</strong>

                    </div>

                </div>


                {/* PLANNING */}

                <div className="summary-card">

                    <div className="summary-icon upcoming-icon">
                        <PlayCircle size={22} />
                    </div>

                    <div className="summary-content">

                        <span>Planning</span>

                        <strong>{upcomingProjects}</strong>

                    </div>

                </div>


                {/* ONGOING */}

                <div className="summary-card">

                    <div className="summary-icon ongoing-icon">
                        <Clock3 size={22} />
                    </div>

                    <div className="summary-content">

                        <span>Ongoing Projects</span>

                        <strong>{ongoingProjects}</strong>

                    </div>

                </div>


                {/* ON HOLD */}

                <div className="summary-card">

                    <div className="summary-icon on-hold-icon">
                        <PauseCircle size={22} />
                    </div>

                    <div className="summary-content">

                        <span>On Hold</span>

                        <strong>{onHoldProjects}</strong>

                    </div>

                </div>


                {/* COMPLETED */}

                <div className="summary-card">

                    <div className="summary-icon completed-icon">
                        <CheckCircle2 size={22} />
                    </div>

                    <div className="summary-content">

                        <span>Completed</span>

                        <strong>{completedProjects}</strong>

                    </div>

                </div>

            </div>


            {/* ADD / EDIT PROJECT FORM */}

            {showForm && (

                <div className="project-form-wrapper">

                    <div className="project-form-card">


                        {/* FORM HEADER */}

                        <div className="project-form-top">

                            <div className="project-form-header">

                                <h2>
                                    {editingProject
                                        ? "Edit Project"
                                        : "Add New Project"}
                                </h2>

                                <p>
                                    Enter the project details below
                                </p>

                            </div>


                            <button
                                type="button"
                                className="project-close-btn"
                                onClick={handleCloseForm}
                            >
                                ×
                            </button>

                        </div>


                        {/* FORM ERROR */}

                        {formError && (

                            <div className="project-form-error">
                                {formError}
                            </div>

                        )}


                        {/* FORM GRID */}

                        <div className="project-form-grid">


                            {/* PROJECT NAME */}

                            <div className="form-group project-name-field">

                                <label>
                                    Project Name
                                    <span className="required-marker">*</span>
                                </label>

                                <input
                                    type="text"
                                    name="project_name"
                                    value={projectForm.project_name}
                                    onChange={handleChange}
                                    placeholder="Enter project name"
                                />

                            </div>


                            {/* PROJECT MANAGER */}

                            <div className="form-group project-manager-field">

                                <label>
                                    Project Manager
                                    <span className="required-marker">*</span>
                                </label>

                                <select
                                    name="project_manager"
                                    value={projectForm.project_manager}
                                    onChange={handleChange}
                                >

                                    <option value="">
                                        Select Project Manager
                                    </option>

                                    {users.map((user) => (

                                        <option
                                            key={user.id}
                                            value={user.id}
                                        >
                                            {user.username}
                                        </option>

                                    ))}

                                </select>

                            </div>


                            {/* PROJECT TYPE */}

                            <div className="form-group project-type-field">

                                <label>
                                    Project Type
                                    <span className="required-marker">*</span>
                                </label>


                                <div className="project-type-client-box">

                                    <div className="project-type-options">


                                        {/* INTERNAL PROJECT */}

                                        <label className="project-radio">

                                            <input
                                                type="radio"
                                                name="project_type"
                                                value="Internal"
                                                checked={
                                                    projectForm.project_type === "Internal"
                                                }
                                                onChange={handleChange}
                                            />

                                            Internal Project

                                        </label>


                                        {/* CLIENT PROJECT */}

                                        <label className="project-radio">

                                            <input
                                                type="radio"
                                                name="project_type"
                                                value="Client"
                                                checked={
                                                    projectForm.project_type === "Client"
                                                }
                                                onChange={handleChange}
                                            />

                                            Client Project

                                        </label>

                                    </div>


                                    {/* CLIENT DROPDOWN */}

                                    {projectForm.project_type === "Client" && (

                                        <div className="project-client-dropdown">

                                            <label>
                                                Select Client
                                                <span className="required-marker">*</span>
                                            </label>

                                            <select
                                                name="client"
                                                value={projectForm.client}
                                                onChange={handleChange}
                                            >

                                                <option value="">
                                                    Select Client Name
                                                </option>

                                                {clients.map((client) => (

                                                    <option
                                                        key={client.id}
                                                        value={client.id}
                                                    >
                                                        {client.client_name}
                                                    </option>

                                                ))}

                                            </select>

                                        </div>

                                    )}

                                </div>

                            </div>


                            {/* SPRINT DURATION */}

                            <div className="form-group sprint-duration-field">

                                <label>
                                    Sprint Duration (Days)
                                    <span className="required-marker">*</span>
                                </label>

                                <input
                                    type="number"
                                    name="sprint_duration"
                                    value={projectForm.sprint_duration}
                                    onChange={handleChange}
                                    placeholder="Enter number of days"
                                    min="1"
                                />

                            </div>


                            {/* START DATE */}

                            <div className="form-group start-date-field">

                                <label>
                                    Start Date
                                    <span className="required-marker">*</span>
                                </label>

                                <input
                                    type="date"
                                    name="start_date"
                                    value={projectForm.start_date}
                                    min="0001-01-01"
                                    max="9999-12-31"
                                    onChange={handleChange}
                                />

                            </div>


                            {/* END DATE */}

                            <div className="form-group end-date-field">

                                <label>
                                    End Date
                                    <span className="required-marker">*</span>
                                </label>

                                <input
                                    type="date"
                                    name="end_date"
                                    value={projectForm.end_date}
                                    min="0001-01-01"
                                    max="9999-12-31"
                                    onChange={handleChange}
                                />

                            </div>


                            {/* DESCRIPTION */}

                            <div className="form-group full-width description-field">

                                <label>Description</label>

                                <textarea
                                    name="description"
                                    value={projectForm.description}
                                    onChange={handleChange}
                                    placeholder="Enter project description"
                                />

                            </div>

                        </div>


                        {/* FORM ACTIONS */}

                        <div className="project-form-actions">

                            <button
                                type="button"
                                className="cancel-project-btn"
                                onClick={handleCloseForm}
                            >
                                Cancel
                            </button>


                            <button
                                type="button"
                                className="create-project-btn"
                                onClick={handleCreateProject}
                            >

                                {editingProject
                                    ? "Update Project"
                                    : "Create Project"}

                            </button>

                        </div>

                    </div>

                </div>

            )}


            {/* PROJECT TABLE */}

            <div className="projects-card">

                <div className="projects-table">


                    {/* TABLE HEADER */}

                    <div className="table-header">

                        <span>Projects</span>

                        <span>Start Date</span>

                        <span>End Date</span>

                        <span>Progress</span>

                        <span>Actions</span>

                    </div>


                    {/* TABLE ROWS */}

                    {currentProjects.length > 0 ? (

                        currentProjects.map((project) => (

                            <div
                                className="table-row"
                                key={project.id}
                            >


                                {/* PROJECT NAME */}

                                <div className="project-name">

                                    <div className="project-icon">
                                        <FolderKanban size={18} />
                                    </div>

                                    <div className="project-name-details">

                                        <Link
                                            to={`/projects/${project.id}`}
                                            className="project-name-link"
                                        >
                                            {project.project_name}
                                        </Link>


                                        {project.client_name && (

                                            <span className="project-client-name">
                                                Client: {project.client_name}
                                            </span>

                                        )}

                                    </div>

                                </div>


                                {/* START DATE */}

                                <span>
                                    {project.start_date || "-"}
                                </span>


                                {/* END DATE */}

                                <span>
                                    {project.end_date || "-"}
                                </span>


                                {/* PROGRESS */}

                                <div className="project-progress">

                                    <div className="progress-bar">

                                        <div
                                            className={`progress-fill ${
                                                (project.progress || 0) < 50
                                                    ? "progress-orange"
                                                    : "progress-green"
                                            }`}
                                            style={{
                                                width: `${Math.min(
                                                    Math.max(
                                                        Number(project.progress) || 0,
                                                        0
                                                    ),
                                                    100
                                                )}%`
                                            }}
                                        />

                                    </div>


                                    <span className="progress-percentage">
                                        {project.progress || 0}%
                                    </span>

                                </div>


                                {/* ACTIONS */}

                                <div className="action-menu">

                                    <button
                                        type="button"
                                        className="action-button"
                                        onClick={() => {

                                            setOpenAction(
                                                openAction === project.id
                                                    ? null
                                                    : project.id
                                            );

                                        }}
                                    >

                                        <MoreVertical size={18} />

                                    </button>


                                    {openAction === project.id && (

                                        <div className="action-dropdown">

                                            {/* EDIT */}

                                            <button
                                                type="button"
                                                onClick={() => {

                                                    setOpenAction(null);

                                                    handleEditProject(project);

                                                }}
                                            >
                                                Edit
                                            </button>


                                            {/* DELETE */}

                                            <button
                                                type="button"
                                                onClick={() => {

                                                    setOpenAction(null);

                                                    handleDeleteProject(project.id);

                                                }}
                                            >
                                                Delete
                                            </button>

                                        </div>

                                    )}

                                </div>

                            </div>

                        ))

                    ) : (

                        <div className="no-projects">
                            No projects found.
                        </div>

                    )}

                </div>


                {/* PAGINATION */}

                <div className="project-pagination">

                    <span className="project-pagination-info">

                        Showing{" "}
                        {totalProjects === 0
                            ? 0
                            : startIndex + 1}

                        {" "}to{" "}

                        {Math.min(endIndex, totalProjects)}

                        {" "}of{" "}

                        {totalProjects} projects

                    </span>


                    <div className="project-pagination-buttons">


                        {/* PREVIOUS */}

                        <button
                            type="button"
                            className="project-page-btn"
                            disabled={currentPage === 1}
                            onClick={() =>
                                setCurrentPage((prev) => prev - 1)
                            }
                        >
                            Previous
                        </button>


                        {/* PAGE NUMBERS */}

                        {Array.from(
                            { length: totalPages },
                            (_, index) => (

                                <button
                                    key={index + 1}
                                    type="button"
                                    className={`project-page-number ${
                                        currentPage === index + 1
                                            ? "active"
                                            : ""
                                    }`}
                                    onClick={() =>
                                        setCurrentPage(index + 1)
                                    }
                                >
                                    {index + 1}
                                </button>

                            )
                        )}


                        {/* NEXT */}

                        <button
                            type="button"
                            className="project-page-btn"
                            disabled={
                                currentPage >= totalPages ||
                                totalPages === 0
                            }
                            onClick={() =>
                                setCurrentPage((prev) => prev + 1)
                            }
                        >
                            Next
                        </button>

                    </div>

                </div>

            </div>


            {/* TOAST NOTIFICATIONS */}

            <ToastContainer
                position="top-right"
                autoClose={3000}
                hideProgressBar={false}
                newestOnTop
                closeOnClick
                pauseOnHover
                theme="colored"
            />

        </div>

    );

};


export default Projects;
