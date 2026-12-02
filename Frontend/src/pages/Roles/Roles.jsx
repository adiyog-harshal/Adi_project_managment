import { useEffect, useState } from "react";

import {
    Plus,
    Pencil,
    Trash2,
    ShieldCheck,
    Search,
    MoreVertical,
} from "lucide-react";

import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

import RoleModal from "./RoleModal";
import "./Roles.css";
import api from "../../services/api";

function Roles() {

    const [roles, setRoles] = useState([]);
    const [openStatusId, setOpenStatusId] = useState(null);

    const [isModalOpen, setIsModalOpen] = useState(false);

    const [selectedRole, setSelectedRole] = useState(null);

    const [search, setSearch] = useState("");
    const [currentPage, setCurrentPage] = useState(1);
    const [rolesPerPage] = useState(5);

    const [openActionId, setOpenActionId] = useState(null);

    const fetchRoles = async () => {
        try {
            const response = await api.get("roles/");

            setRoles(response.data.map((role) => ({
                id: role.id,
                name: role.role_name,
                is_active: role.is_active,
                status: role.is_active ? "Active" : "Inactive"
            })));
        } catch (error) {
            console.error("Failed to fetch roles:", error);
        }
    };

    useEffect(() => {
        fetchRoles();
    }, []);


    const handleToggleRoleStatus = async (role, newStatus) => {
         try {
            await api.patch(`roles/${role.id}/`, {
                is_active: newStatus,
            });

            setOpenStatusId(null);
            await fetchRoles();
        } catch (error) {
            console.error(
                "Failed to update role status:",
                error.response?.data || error
            );
            alert("Failed to update role status.");
        }
    };

    const handleSelectStatus = async (role, isActive) => {
        if (role.is_active === isActive){
            setOpenStatusId(null);
            return;
        }

        await handleToggleRoleStatus(role, isActive);
    };
    // Open Add Role modal
    const handleAddRole = () => {
        setSelectedRole(null);
        setIsModalOpen(true);
    };

    const handleEditRole = (role) => {
        setSelectedRole(role);
        setIsModalOpen(true);
    };

    const handleDeleteRole = async (id) => {

        const confirmed = window.confirm(
            "Are you sure you want to delete this role?"
        );

        if (!confirmed) {
            return;
        }

        try {
            await api.delete(`roles/${id}/`);

            await fetchRoles();

            alert("Role deleted successfully.");

        } catch (error) {
            console.error(
                "Failed to delete role:",
                error.response?.data || error
            );

            alert("Failed to delete role.");
        }
    };
    // Save role
    const handleSaveRole = async (roleData) => {
        const isEditing = !!selectedRole;

        const payload = {
            role_name: roleData.name.trim(),
            is_active: selectedRole
                ? roleData.status === "Active"
                : true,
        };

        try {
            if (isEditing) {
                await api.put(`roles/${selectedRole.id}/`, payload);
            } else {
                await api.post("roles/", payload);
            }

            await fetchRoles();

            setIsModalOpen(false);
            setSelectedRole(null);

            // Success toast
            toast.success(
                isEditing
                    ? "Role updated successfully!"
                    : "Role created successfully!"
            );

        } catch (error) {
            console.error(
                "Failed to save role:", 
                error.response?.data || error
            );
            toast.error("Failed to save role. Please try again.");
            
        }
    };
    // Search
const filteredRoles = roles.filter((role) => {
    const searchText = search.toLowerCase();

    return role.name.toLowerCase().includes(searchText);
});

// Pagination
const indexOfLastRole = currentPage * rolesPerPage;
const indexOfFirstRole = indexOfLastRole - rolesPerPage;

const currentRoles = filteredRoles.slice(
    indexOfFirstRole,
    indexOfLastRole
);

const totalPages = Math.ceil(filteredRoles.length / rolesPerPage);

const handleSearch = (value) => {
    setSearch(value);
    setCurrentPage(1);
};

    return (
        <div className="roles-page">

            {/* Header */}
            <div className="page-header">

                <div>

                    <div className="page-title-wrapper">

                        <ShieldCheck
                            size={27}
                            className="page-title-icon"
                        />
                        <h1>
                            Role Management
                        </h1>
                    </div>

                    <p className="page-description">
                        Manage roles and permissions
                    </p>

                </div>

                <button
                    className="add-role-button"
                    onClick={handleAddRole}
                >
                    <Plus size={18} />
                    Add Role
                </button>

            </div>

            <div className="roles-card">

                <div className="card-header">
                    <div>
                        <h2>Roles</h2>
                        <p>{roles.length} roles configured</p>
                    </div>

                    <div className="roles-search-wrapper">
                        <Search size={18} />

                        <input
                            type="text"
                            placeholder="Search roles..."
                            value={search}
                            onChange={(e) => handleSearch(e.target.value)}
                        />
                    </div>
                </div>

                {/* Table */}
                <div className="table-container">

                    <table>

                        <thead>
                            <tr>
                                <th>Role Name</th>
                                <th>Status</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>

                            {filteredRoles.length === 0 ? (
                               <tr>
                                    <td colSpan="3" className="empty-state">
                                        No roles found
                                    </td>
                                </tr>

                            ) : (

                                currentRoles.map((role, index) => (

                                    <tr key={role.id}>
                                        <td>

                                            <div className="role-name">

                                                <div className="role-icon">
                                                    <ShieldCheck size={17} />
                                                </div>

                                                {role.name}

                                            </div>

                                        </td>
                                    <td>
                                        <div className="status-dropdown-wrapper">
                                            <button
                                                type="button"
                                                className={`status ${
                                                    role.is_active ? "active-status" : "inactive-status"
                                                }`}
                                                onClick={() =>
                                                    setOpenStatusId(
                                                        openStatusId === role.id ? null : role.id
                                                    )
                                                }
                                            >
                                                {role.is_active ? "Active" : "Inactive"}
                                            </button>
                                        </div>
                                    </td>
                                        <td>
                                            <div className="role-actions-menu">
                                                <button
                                                    type="button"
                                                    className="role-actions-trigger"
                                                    title="Actions"
                                                    aria-label={`Actions for ${role.name}`}
                                                    onClick={() =>
                                                        setOpenActionId(
                                                            openActionId === role.id ? null : role.id
                                                        )
                                                    }
                                                >
                                                    <MoreVertical size={20} />
                                                </button>

                                                 {openActionId === role.id && (
                                                    <div className="role-actions-dropdown">
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                setOpenActionId(null);
                                                                handleEditRole(role);
                                                            }}
                                                        >
                                                            Edit
                                                        </button>

                                                        <button
                                                            type="button"
                                                            className="role-delete-action"
                                                            onClick={() => {
                                                                setOpenActionId(null);
                                                                handleDeleteRole(role.id);
                                                            }}
                                                        >
                                                            Delete
                                                        </button>
                                                    </div>
                                                 )}
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}

                        </tbody>
                    </table>
                </div>
                
                {/* Pagination */}
                {filteredRoles.length > 0 && (
                    <div className="roles-pagination">

                        <p>
                            Showing {indexOfFirstRole + 1} to{" "}
                            {Math.min(indexOfLastRole, filteredRoles.length)} of{" "}
                            {filteredRoles.length} roles
                        </p>

                        <div className="pagination-buttons">

                            <button
                                type="button"
                                disabled={currentPage === 1}
                                onClick={() => setCurrentPage((prev) => prev - 1)}
                            >
                                Previous
                            </button>

                            {Array.from(
                                { length: totalPages },
                                (_, index) => index + 1
                            ).map((page) => (
                                <button
                                    type="button"
                                    key={page}
                                    className={currentPage === page ? "active-page" : ""}
                                    onClick={() => setCurrentPage(page)}
                                >
                                    {page}
                                </button>
                            ))}

                            <button
                                type="button"
                                disabled={currentPage === totalPages}
                                onClick={() => setCurrentPage((prev) => prev + 1)}
                            >
                                Next
                            </button>

                        </div>
                    </div>
                )}
            </div>

            {/* Modal */}
            <RoleModal
                isOpen={isModalOpen}
                onClose={() => {
                    setIsModalOpen(false);
                    setSelectedRole(null);
                }}
                onSave={handleSaveRole}
                role={selectedRole}
            />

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
}
export default Roles;
