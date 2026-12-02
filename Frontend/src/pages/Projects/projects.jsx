import React, { useEffect, useState, useRef } from "react";

import {
    Plus,
    Search,
    MoreVertical,
    Pencil,
    Trash2,
    FolderKanban,
    Bell,
    PauseCircle,
    PlayCircle,
    Clock3,
    CheckCircle2,
    X
} from "lucide-react";
import { Link, useParams, useNavigate } from "react-router-dom";
import api from "../../services/api";
import "./projects.css";
import CommonSearch from "../../components/Common/Common.jsx";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
const Projects = () => {

    const [showForm, setShowForm] = useState(false);
    const [users, setUsers] = useState([]);
    const [projects, setProjects] = useState([]);

    const [notifications, setNotifications] = useState([]);
    const notificationRef = useRef(null);
    const [showNotifications, setShowNotifications] = useState(false);

    const unreadCount = notifications.filter(
        (notification) => !notification.is_read
    ).length;

    const [search, setSearch] = useState("");
    const [openAction, setOpenAction] = useState(null);

    const navigate = useNavigate();

    const [editingProject, setEditingProject] = useState(null);

    const [clients, setClients] = useState([]);

    const [currentPage, setCurrentPage] = useState(1);

    const projectsPerPage = 5;

    const totalProjectCount = projects.length;

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const upcomingProjects = projects.filter((project) => {

        if (!project.start_date) return false;

        const startDate = new Date(project.start_date);
        startDate.setHours(0, 0, 0, 0);

        return startDate > today;
    }).length;

    const ongoingProjects = projects.filter((project) => {

        if (!project.start_date || !project.end_date) {
            return false;
        }

        const startDate = new Date(project.start_date);
        const endDate = new Date(project.end_date);

        startDate.setHours(0, 0, 0, 0);
        endDate.setHours(0, 0, 0, 0);

        return startDate <= today && endDate >= today;
    }).length;

    const completedProjects = projects.filter(
        (project) => project.status === "Completed"
    ).length;

    // GET COMPLETED PROJECT NAMES
const completedProjectList = projects.filter(
    (project) => project.status === "Completed"
);

// DISPLAY COMPLETED PROJECTS IN CONSOLE
useEffect(() => {
    if (projects.length > 0) {
        console.log("Completed Projects:");

        console.table(
            completedProjectList.map((project) => ({
                id: project.id,
                project_name: project.project_name,
                status: project.status
            }))
        );
    }
}, [projects]);

useEffect(() => {
    const handleClickOutside = (event) => {
        if (
            notificationRef.current &&
            !notificationRef.current.contains(event.target)
        ) {
            setShowNotifications(false);
        }
    };

    const handleEscape = (event) => {
        if (event.key === "Escape") {
            setShowNotifications(false);
        }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);

    return () => {
        document.removeEventListener("mousedown", handleClickOutside);
        document.removeEventListener("keydown", handleEscape);
    };
}, []);

    const [selectedProject, setSelectedProject] = useState(null);

    const [projectForm, setProjectForm] = useState({
        project_name: "",
        project_type: "Internal",
        client: "",
        sprint_duration: "14",
        start_date: "",
        end_date: "",
        project_manager: "",
        description:""
    });

    const [formError, setFormError] = useState("");

    const handleChange = (e) => {

        const { name, value } = e.target;

        setProjectForm({
            ...projectForm,
            [name]: value
        });

    };

    // HANDLECREATE
    const handleCreateProject = async () => {

        setFormError("");

        if (!projectForm.project_name.trim()) {
            setFormError("Project name is required.");
            return;
        }

        if (
            projectForm.project_type === "Client" &&
            !projectForm.client
        ) {
            setFormError("Please select a client.");
            return;
        }

        if (!projectForm.start_date) {
            setFormError("Start date is required.");
            return;
        }

        if (!projectForm.end_date) {
            setFormError("End date is required.");
            return;
        }

        if (
            !/^\d{4}-\d{2}-\d{2}$/.test(projectForm.start_date) ||
            !/^\d{4}-\d{2}-\d{2}$/.test(projectForm.end_date)
        ) {
            setFormError("Start and end dates must use a four-digit year.");
            return;
        }

        if (
            new Date(projectForm.end_date) <=
            new Date(projectForm.start_date)
        ) {
            setFormError("End date must be after the start date.");
            return;
        }

        if (!projectForm.project_manager) {
            setFormError("Project Manager is required.");
            return;
        }

        try {
            const isEditing = !!editingProject;

            if (isEditing) {

                await api.put(
                    `projects/${editingProject.id}/`,
                    projectForm
                );

            } else {

                await api.post(
                    "projects/",
                    projectForm
                );

            }

            toast.success(
                isEditing
                    ? "Project updated successfully!"
                    : "Project created successfully!"
            );

            await fetchProjects();

            setShowForm(false);
            setEditingProject(null);

            setProjectForm({
                project_name: "",
                start_date: "",
                end_date: "",
                project_manager: "",
                description: ""
            });

        } catch (error) {

            console.error("Project save error:", error);

            const backendError = error.response?.data;

            if (backendError?.project_name) {
                setFormError(backendError.project_name[0]);
            } else if (backendError?.detail) {
                setFormError(backendError.detail);
            } else {
                setFormError("Unable to save project. Please try again.");
            }
        }
    };

    const filteredProjects = projects.filter((project) =>
        [
            project.project_name,
            project.status,
            project.description,
        ].some((value) =>
            String(value || "")
                .toLowerCase()
                .includes(search.trim().toLowerCase())
        )
    );

    const fetchProjects = async () => {
        try {
            const response = await api.get("projects/");

            setProjects([...response.data].reverse());
        } catch (error) {
            console.error("Error fetching projects:", error);
        }
    };

    const fetchUsers = async () => {
        try {
            const response = await api.get("users/");

            console.log("Users:", response.data);

            setUsers(response.data);
        } catch (error) {
            console.error("Error fetching users:", error);
        }
    };

    // NOTIFICATIONS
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
                        new Date(b.created_at) - new Date(a.created_at)
                )
            );
        } catch (error) {
            console.error("Error fetching notifications:", error);
        }
    };

    useEffect(() => {
        fetchProjects();
        fetchUsers();
        fetchClients();
        fetchNotifications();

        const interval = setInterval(fetchNotifications, 30000);
        return () => clearInterval(interval);
    }, []);

    const markAsRead = async (notificationId) => {
        try {
            await api.put(
                `projects/notifications/${notificationId}/read`,
                { is_read: true }
            );

            setNotifications((prev) =>
                prev.map((notification) =>
                    notification.id === notificationId
                        ? { ...notification, is_read: true }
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

    const totalProjects = filteredProjects.length;

    const totalPages = Math.ceil(
        totalProjects / projectsPerPage
    );

    const startIndex =
        (currentPage - 1) * projectsPerPage;

    const endIndex =
        startIndex + projectsPerPage;

    const currentProjects =
        filteredProjects.slice(startIndex, endIndex);

    const onHoldProjects = projects.filter(
        (project) => project.status === "On Hold"
    ).length;

    // EDIT PROJECT
    const handleEditProject = (project) => {
        setFormError("");

        setProjectForm({
            project_name: project.project_name || "",
            project_type: project.project_type || "Internal",
             client: project.client?.id || project.client || "",
            start_date: project.start_date || "",
            end_date: project.end_date || "",
            project_manager: 
                project.project_manager?.id ||
                project.project_manager_id ||
                project.project_manager ||
                "",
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

            await fetchProjects();

        } catch (error) {

            console.error("Delete project error:", error);

            alert("Failed to delete project.");

        }
    };

    const calculateProgress = (project) => {
        if (!project.start_date || !project.end_date) {
            return 0;
        }

        const start = new Date(project.start_date);
        const end = new Date(project.end_date);
        const today = new Date();

        start.setHours(0, 0, 0, 0);
        end.setHours(23, 59, 59, 999);
        today.setHours(0, 0, 0, 0);

        // Before project starts
        if (today < start) {
            return 0;
        }

        // Project completed
        if (today >= end) {
            return 100;
        }

        // TOTAL PROJECT DURATION
        const totalDuration = end.getTime() - start.getTime();

        // TIME ELAPSED SINCE PROJECT STARTED
        const elapsedDuration = today.getTime() - start.getTime();

        // CALCULATE PERCENTAGE
        const progress = Math.round(
            (elapsedDuration / totalDuration) * 100
        );

        return Math.min(Math.max(progress, 0), 100);
    };

    const fetchClients = async () => {
        try {
            const response = await api.get("clients/");
            setClients(
                Array.isArray(response.data)
                    ? response.data
                    : response.data.results || []
            );
        } catch (error) {
            console.error("Error fetching clients:", error);
        }
    };
   


    return (

        <div className={`projects-page ${showForm ? "form-open" : "" }`}>

            {/* PAGE HEADER */}

            <div className="projects-header">

                <div className="projects-top-header">
                    <div className="page-title-wrapper">
                        <FolderKanban
                            size={27}
                            className="page-title-icon"
                        />
                        <h1>Project Management </h1>
                        {/* <p>Manage and track all your projects.</p> */}
                    </div>

                    <div className="projects-header-search">
                        <CommonSearch
                            search={search}
                            setSearch={setSearch}
                            placeholder="Search projects..."
                        />
                    </div>

                    <button
                        type="button"
                        className="add-project-btn"
                        onClick={() => setShowForm(true)}
                    >
                        + Add Project
                    </button>
                </div>


                <div className="project-header-actions">

                    <div className="notification-wrapper" ref={notificationRef}>
                        <button
                            className="header-icon-btn"
                            title="Notifications"
                            onClick={() => {
                                const nextState = !showNotifications;
                                setShowNotifications(nextState);

                                if (nextState) {
                                    fetchNotifications();
                                }
                            }}
                        >
                            <Bell size={19} />

                            {unreadCount > 0 && (
                                <span className="notification-badge">
                                    {unreadCount > 99 ? "99+" : unreadCount}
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
                                    notifications.map(notification => (
                                        <div
                                            key={notification.id}
                                            className={`notification-item ${
                                                !notification.is_read ? "unread" : ""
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
                                                <span className="unread-indicator" />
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

                <div className="summary-card">
                    <div className="summary-icon total-icon">
                        <FolderKanban size={22} />
                    </div>

                    <div className="summary-content">
                        <span>Total Projects</span>
                        <strong>{totalProjectCount}</strong>
                    </div>
                </div>


                <div className="summary-card">
                    <div className="summary-icon upcoming-icon">
                        <PlayCircle size={22} />
                    </div>

                    <div className="summary-content">
                        <span>Planning </span>
                        <strong>{upcomingProjects}</strong>
                    </div>
                </div>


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
                    <div className="summary=icon on-hold-icon">
                        <PauseCircle size={22} />
                    </div>
                    <div className="summary-content">
                        <span>On Hold</span>
                        <strong>{onHoldProjects}</strong>
                    </div>
                </div>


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

            {/* ADD PROJECT FORM */}
            {showForm && (
                <div className="project-form-wrapper">
                    <div className="project-form-card">

                        <div className="project-form-top">


                            <div className="project-form-header">    
                                <h2>{editingProject ? "Edit Project" : "Add New Project"}</h2>

                                <p>Enter the project details below</p>


                            </div>

                                <button
                                    type="button"
                                    className="project-close-btn"
                                    onClick={() => {
                                        setShowForm(false);
                                        setFormError("");
                                    }}

                                >
                                    x
                                </button>
                        </div>


                            {formError && (
                                <div className="project-form-error">
                                    {formError}
                                </div>
                            )}

                            <div className="project-form-grid">
                            {/* PROJECT NAME */}
                            <div className="form-group project-name-field">
                                <label>
                                    Project Name <span className="required-marker">*</span>
                                </label>
                                <input
                                    type="text"
                                    name="project_name"
                                    value={projectForm.project_name}
                                    onChange={handleChange}
                                    placeholder="Enter project name"
                                />
                            </div>


                                <div className="form-group project-manager-field">
                                    <label>
                                        Project Manager <span className="required-marker">*</span>
                                    </label>

                                    <select
                                        name="project_manager"
                                        value={projectForm.project_manager}
                                        onChange={handleChange}
                                    >
                                        <option value="">Select Project Manager</option>

                                        {users.map((user) => {
                                            const fullName = 
                                                `${user.first_name || ""} ${user.last_name || ""}`.trim()
                                                || user.username?.replace(/_/g, " ");

                                            const designation = 
                                                typeof user.designation === "object"
                                                    ? user.designation?.name ||
                                                      user.designation?.designation_name 
                                                    : user.designation_name || user.designation;
                                            
                                            return(
                                                <option key={user.id} value={user.id}>
                                                    {fullName}
                                                    {designation ? ` - ${designation}` : ""}
                                                </option>
                                            );
                                        })}
                                    </select>
                                </div>

                                {/* PROJECT TYPE */}
                                <div className="form-group project-type-field">
                                    <label>
                                        Project Type <span className="required-marker">*</span>
                                    </label>
                                    <div className="project-type-client-box">
                                        <div className="project-type-options">

                                            <label className="project-radio">
                                                <input
                                                    type="radio"
                                                    name="project_type"
                                                    value="Internal"
                                                    checked={projectForm.project_type === "Internal"}
                                                    onChange={handleChange}
                                                />
                                                Internal Project
                                            </label>

                                            <label className="project-radio">
                                                <input
                                                    type="radio"
                                                    name="project_type"
                                                    value="Client"
                                                    checked={projectForm.project_type === "Client"}
                                                    onChange={handleChange}
                                                />
                                                Client Project
                                            </label>

                                        </div>

                                        {projectForm.project_type === "Client" && (
                                            <div className="project-client-dropdown">
                                                <label>
                                                    Select Client <span className="required-marker">*</span>
                                                </label>

                                                <select
                                                    name="client"
                                                    value={projectForm.client}
                                                    onChange={handleChange}
                                                >
                                                    <option value="">Select Client Name</option>

                                                    {clients.map((client) => (
                                                        <option key={client.id} value={client.id}>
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
                                        Sprint Duration (Days) <span className="required-marker">*</span>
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
                                    Start Date <span className="required-marker">*</span>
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
                                    End Date <span className="required-marker">*</span>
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

                            {/* DESCRIPTION - FULL WIDTH */}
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

                            <div className="project-form-actions">

                                <button
                                    type="button"
                                    className="cancel-project-btn"
                                    onClick={() => {
                                        setShowForm(false);
                                        setFormError("");
                                    }}
                                >
                                    Cancel
                                </button>

                                <button
                                    type="button"
                                    className="create-project-btn"
                                    onClick={handleCreateProject}
                                >
                                    {editingProject ? "Update Project" : "Create Project"}                                     
                                </button>

                            </div>



                    </div>
                </div>

            )}

            {/* PROJECT TABLE */}
            <div className="projects-card">

                {/* TABLE */}

                <div className="projects-table">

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
                <div className="table-row" key={project.id}>

                    {/* PROJECT */}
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
                    <span>{project.end_date || "_"}</span>

                    {/* PROGRESS */}
                    <div className="project-progress">

                         <div className="progress-bar">
                            <div
                                className={`progress-fill ${
                                    (project.progress|| 0) < 50
                                        ? "progress-orange"
                                        : "progress-green"
                                }`}
                                style={{
                                    width: `${project.progress || 0}%`
                                }}
                            />
                        </div>

                        <span className="progress-percentage">
                            {project.progress || 0}%
                        </span>

                    </div>

                    {/* STATUS */}


                    {/* ACTION */}
                    <div
                        className="action-menu"
                    >                        
                        <button
                            type="button"
                            className="action-button"
                            onClick={() => {


                                setOpenAction(
                                    openAction === project.id ? null : project.id
                                );
                            }}
                        >
                            <MoreVertical size={18} />
                        </button>

                        {openAction === project.id && (
                            <div
                                className="action-dropdown"

                            >
                                <button
                                    type="button"
                                    onClick={() => {
                                        setOpenAction(null);
                                        handleEditProject(project);
                                    }}
                                >
                                    Edit
                                </button>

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

                </div> {/* Close projects-table */}
 
                {/* PAGINATION - OUTSIDE TABLE */}
                <div className="project-pagination">
                    <span className="project-pagination-info">
                        Showing {totalProjects === 0 ? 0 : startIndex + 1} to{" "}
                        {Math.min(endIndex, totalProjects)} of {totalProjects} projects
                    </span>

                    <div className="project-pagination-buttons">

                        <button
                            type="button"
                            className="project-page-btn"
                            disabled={currentPage === 1}
                            onClick={() => setCurrentPage(currentPage - 1)}
                        >
                            Previous
                        </button>

                        {Array.from({ length: totalPages }, (_, index) => (
                            <button
                                key={index + 1}
                                type="button"
                                className={`project-page-number ${
                                    currentPage === index +1 ? "active" : ""
                                }`}
                                onClick={() => setCurrentPage(index + 1)}
                            >
                                {index + 1}
                            </button>
                        ))}

                        <button
                            type="button"
                            className="project-page-btn"
                            disabled={currentPage >= totalPages}
                            onClick={() => setCurrentPage(currentPage + 1)}
                        >
                            Next
                        </button>
                    </div>
                </div>
            </div>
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
