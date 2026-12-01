
import { useEffect, useState } from "react";
import {
    Handshake,
    MoreVertical,
    Pencil,
    Plus,
    Search,
    Trash2,
    X,
    UserPlus,
    Copy,
    Eye,
    EyeOff
} from "lucide-react";

import { PMSPageHeader } from "../../components/Common/Common";
import api from "../../services/api";
import "./client.css";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

const emptyClient = {
    client_name: "",
    project_name: "",
    email: "",
    country_code: "+91",
    phone_number: "",
    address: "",
};


function getErrorMessage(error) {
    const responseData = error.response?.data;

    if (responseData?.detail) {
        return typeof responseData.detail === "string"
            ? responseData.detail
            : JSON.stringify(responseData.detail);
    }

    if (responseData && typeof responseData === "object") {
        const messages = Object.entries(responseData).flatMap(([field, value]) => {
            const details = Array.isArray(value) ? value : [value];

            return details.map((detail) =>
                `${field.replaceAll("_", " ")}: ${
                    typeof detail === "string"
                        ? detail
                        : JSON.stringify(detail)
                }`
            );
        });

        if (messages.length) {
            return messages.join(" ");
        }
    }

    if (!error.response) {
        return `Could not connect to the API at ${api.defaults.baseURL}. Make sure the Django server is running. (${error.message})`;
    }

    return `The server returned ${error.response.status}. ${
        typeof responseData === "string" && responseData
            ? responseData.slice(0, 300)
            : error.message
    }`;
}


export default function Clients() {
    const [clients, setClients] = useState([]);
    const [search, setSearch] = useState("");
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingClient, setEditingClient] = useState(null);
    const [openMenuId, setOpenMenuId] = useState(null);
    const [form, setForm] = useState(emptyClient);
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [error, setError] = useState("");

    const [credentials, setCredentials] = useState(null);
    const [selectedClient, setSelectedClient] = useState(null);

    const [isCreatingAccountId, setIsCreatingAccountId] = useState(null);

    const [showCredentialPassword, setShowCredentialPassword] = useState(false);

    const [copyMessage, setCopyMessage] = useState("");

    

    const fetchClients = async () => {
        try {
            const response = await api.get("clients/");

            const data = response.data;

            setClients(
                Array.isArray(data) ? data : data.results || []
            );
            setError("");

        } catch (requestError) {
            console.error("Failed to fetch clients:", requestError);

            setError(getErrorMessage(requestError));
        } finally {
            setIsLoading(false);
        }
    };


    useEffect(() => {
        fetchClients();
    }, []);

    useEffect(() => {
        let isCurrent = true;

        api.get("clients/")
            .then((response) => {
                if (isCurrent) {
                    setClients(response.data);
                    setError("");
                }
            })
            .catch((requestError) => {
                console.error("Failed to fetch clients:", requestError);

                if (isCurrent) {
                    setError(getErrorMessage(requestError));
                }
            })
            .finally(() => {
                if (isCurrent) {
                    setIsLoading(false);
                }
            });

        return () => {
            isCurrent = false;
        };
    }, []);


    const filteredClients = clients.filter((client) =>
        [
            client.client_name,
            client.project_name,
            client.email,
            client.phone_number,
        ]
            .join(" ")
            .toLowerCase()
            .includes(search.trim().toLowerCase())
    );


    const openAddForm = () => {
        setEditingClient(null);
        setForm(emptyClient);
        setError("");
        setIsModalOpen(true);
    };


    const openEditForm = (client) => {
        setEditingClient(client);

        setForm({
            client_name: client.client_name || "",
            project_name: client.project_name || "",
            email: client.email || "",
            phone_number: client.phone_number || "",
            address: client.address || "",
        });

        setOpenMenuId(null);
        setError("");
        setIsModalOpen(true);
    };


    const handleSubmit = async (event) => {
        event.preventDefault();
        setIsSaving(true);
        setError("");

        const isEditing = !!editingClient;

        const payload = Object.fromEntries(
            Object.entries(form).map(([key, value]) => [
                key,
                value.trim(),
            ])
        );

        try {
            if (isEditing) {
                await api.put(`clients/${editingClient.id}/`, payload);
            } else {
                await api.post("clients/", payload);
            }

            setIsModalOpen(false);
            setEditingClient(null);
            setForm(emptyClient);

            toast.success(
                isEditing
                    ? "Client updated successfully!"
                    : "Client created successfully!"
            );

            await fetchClients();
        } catch (requestError) {
            console.error("Failed to save client:", requestError);

            const responseData = requestError.response?.data;

            if (responseData?.email) {
                setError(`Email Address: ${responseData.email.join(" ")}`);
            } else {
                setError(getErrorMessage(requestError));
            }

            toast.error(getErrorMessage(requestError));

        } finally {
            setIsSaving(false);
        }
    };

    const handleViewDetails = (client) => {
        setOpenMenuId(null);
        setSelectedClient(client);
    };


    const handleDelete = async (client) => {
        setOpenMenuId(null);

        if (!window.confirm(
            `Delete ${client.client_name}? This cannot be undone.`
        )) {
            return;
        }

        setError("");

        try {
            await api.delete(`clients/${client.id}/`);

            toast.success("Client deleted successfully!");

            await fetchClients();
        } catch (requestError) {
            console.error("Failed to delete client:", requestError);
            setError(getErrorMessage(requestError));
            toast.error(getErrorMessage(requestError));
        }
    };

    const handleCreateAccount = async (client) => {

        setOpenMenuId(null);
        setError("");

        setIsCreatingAccountId(client.id);

        try {
            
            const response = await api.post(
                `clients/${client.id}/create-account/`
            );
            // Save credentials 
            setCredentials({
                clientName: client.client_name,
                username: response.data.username,
                password: response.data.password
            });

            setShowCredentialPassword(false);
            setCopyMessage("");

            toast.success("Client login account created successfully!");

            await fetchClients();
        
        } catch (requestError) {
            console.error("Create client account error:", requestError);

            setError(getErrorMessage(requestError));
            toast.error(getErrorMessage(requestError));
        
        } finally {
            setIsCreatingAccountId(null);
        }
    };

    const handleCopyCredentials = async () => {

        if (!credentials) return;

        const text = `
    Client Name: ${credentials.clientName}
    Username: ${credentials.username}
    Password: ${credentials.password}
    `;
        try {
            await navigator.clipboard.writeText(text);

            setCopyMessage("Credentials copied successfull!y");
            toast.success("Credentials copied successfully!");
        } catch (error) {

            console.error("Copy failed:", error);

            setCopyMessage("Unable to copy. Please copy manually.");
            toast.error("Unable to copy credentials.");
        }
    };

    const handleResetPassword = async (client) => {

        setOpenMenuId(null);
        setError("");

        try {
            const response = await api.post(
                `clients/${client.id}/reset-account-password/`
            );

            setCredentials({
                clientName: client.client_name,
                username: response.data.username,
                password: response.data.password
            });

            setShowCredentialPassword(false);
            setCopyMessage("");
            toast.success("Client password reset successfully!");

        } catch (requestError) {
            console.error("Password reset error:", requestError);
            setError(getErrorMessage(requestError));
            toast.error(getErrorMessage(requestError));
        }
    };

    const closeModal = () => {
        setIsModalOpen(false);
        setEditingClient(null);
        setForm(emptyClient);
        setError("");
    };


    return (
        <section
            className="clients-page"
            onClick={() => setOpenMenuId(null)}
        >
            <PMSPageHeader
                title="Clients"
                subtitle="Manage clients and their projects."
                buttonText="Add Client"
                buttonIcon={<Plus size={16} />}
                onButtonClick={openAddForm}
            />

            {error && !isModalOpen && (
                <div className="clients-error" role="alert">
                    {error}
                </div>
            )}

            <div className="clients-panel">
                <div className="clients-toolbar">
                    <div>
                        <h2>Client Directory</h2>
                        <p>
                            {clients.length} client
                            {clients.length === 1 ? "" : "s"}
                        </p>
                    </div>

                    <label className="clients-search">
                        <Search size={17} aria-hidden="true" />

                        <input
                            type="search"
                            value={search}
                            onChange={(event) =>
                                setSearch(event.target.value)
                            }
                            placeholder="Search clients "
                            aria-label="Search clients "
                        />
                    </label>
                </div>

                <div className="clients-table-wrap">
                    <table className="clients-table">
                        <thead>
                            <tr>
                                <th>Client Name</th>
                                <th>Email</th>
                                <th>Contact</th>
                                <th>Login Account</th>
                                <th>Actions</th>
                            </tr>
                        </thead>

                        <tbody>
                            {isLoading ? (
                                <tr>
                                    <td
                                        className="clients-empty"
                                        colSpan="5"
                                    >
                                        Loading clients...
                                    </td>
                                </tr>
                            ) : filteredClients.length ? (
                                filteredClients.map((client) => (
                                    <tr key={client.id}>
                                        <td>
                                            <span className="client-name">
                                                <span className="client-icon">
                                                    <Handshake size={17} />
                                                </span>
                                                {client.client_name}
                                            </span>
                                        </td>
                                        <td>{client.email || "—"}</td>
                                        <td>{client.phone_number || "—"}</td>

                                        <td>
                                            {isCreatingAccountId === client.id ? (
                                                <span className="client-account-loading">
                                                    Creating...
                                                </span>
                                            ) : client.has_account ? (
                                                <span className="client-account-created">
                                                    Account Created
                                                </span>
                                            ) : (
                                                <span className="client-account-pending">
                                                    Not Created
                                                </span>
                                            )}
                                        </td>
                                        
                                        <td className="client-action-cell">
                                            <div
                                                className="client-action-wrap"
                                                onClick={(event) =>
                                                    event.stopPropagation()
                                                }
                                            >
                                                <button
                                                    type="button"
                                                    className="client-action-button"
                                                    aria-label={`Actions for ${client.client_name}`}
                                                    aria-expanded={
                                                        openMenuId === client.id
                                                    }
                                                    onClick={() =>
                                                        setOpenMenuId(
                                                            openMenuId === client.id
                                                                ? null
                                                                : client.id
                                                        )
                                                    }
                                                >
                                                    <MoreVertical size={19} />
                                                </button>

                                                {openMenuId === client.id && (
                                                    <div className="client-action-menu">

                                                        <button
                                                            type="button"
                                                            onClick={() => handleViewDetails(client)}
                                                        >
                                                            <Eye size={16} />
                                                            Details
                                                        </button>
                                                        {!client.has_account && (
                                                            <button
                                                                type="button"
                                                                disabled={isCreatingAccountId === client.id}
                                                                onClick={() => handleCreateAccount(client)}
                                                            >
                                                                <UserPlus size={16} />
                                                                Create Login
                                                            </button>
                                                        )}
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                openEditForm(client)
                                                            }
                                                        >
                                                            <Pencil size={16} />
                                                            Edit
                                                        </button>

                                                        <button
                                                            type="button"
                                                            className="client-delete-action"
                                                            onClick={() =>
                                                                handleDelete(client)
                                                            }
                                                        >
                                                            <Trash2 size={16} />
                                                            Delete
                                                        </button>

                                                        {client.has_account && (
                                                            <button
                                                                type="button"
                                                                onClick={() => handleResetPassword(client)}
                                                            >
                                                                <UserPlus size={16} />
                                                                Reset Login Password
                                                            </button>
                                                        )}
                                                    </div>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td
                                        className="clients-empty"
                                        colSpan="5"
                                    >
                                        {search
                                            ? "No matching clients found."
                                            : "No clients yet. Add a client to get started."}
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {isModalOpen && (
                <div
                    className="client-modal-backdrop"
                    onMouseDown={closeModal}
                >
                    <section
                        className="client-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="client-modal-title"
                        onMouseDown={(event) =>
                            event.stopPropagation()
                        }
                    >
                        <div className="client-modal-header">
                            <div>
                                <h2 id="client-modal-title">
                                    {editingClient
                                        ? "Edit Client"
                                        : "Add Client"}
                                </h2>

                                <p>
                                    Enter the client and project details.
                                </p>
                            </div>

                            <button
                                type="button"
                                className="client-modal-close"
                                onClick={closeModal}
                                aria-label="Close form"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        {error && (
                            <div className="clients-error" role="alert">
                                {error}
                            </div>
                        )}

                        <form
                            className="client-form"
                            onSubmit={handleSubmit}
                        >
                            {/* CLIENT NAME -MANDATORY */}
                            <label>
                                <span className="client-label-text">
                                    Client Name <span className="required-star">*</span>
                                </span>

                                <input
                                    type="text"
                                    value={form.client_name}
                                    onChange={(event) =>
                                        setForm({
                                            ...form,
                                            client_name: event.target.value,
                                        })
                                    }
                                    required
                                />
                            </label>
                            {/* EMAIL ADRESS -MANDATORY */}
                            <label>
                                <span className="client-label-text">
                                    Email Address <span className="required-star">*</span>
                                </span>

                                <input
                                    type="email"
                                    maxLength="254"
                                    value={form.email}
                                    onChange={(event) =>
                                        setForm({
                                            ...form,
                                            email: event.target.value,
                                        })
                                    }
                                    placeholder="Enter email address"
                                    required
                                />
                            </label>
                            {/* CONTACT NUMBER MANDWATORY */}
                            <label>
                                <span className="client-label-text">
                                    Contact Number <span className="required-star">*</span>

                                </span>

                                <div className="client-phone-group">
                                    <select
                                        value={form.country_code}
                                        onChange={(event) => 
                                            setForm({
                                                ...form,
                                                country_code: event.target.value,
                                            })
                                        }
                                    >
                                        <option value="+91">IN +91</option>
                                        <option value="+1">US +1</option>
                                        <option value="+44">GB +44</option>
                                        <option value="+61">AU +61</option>
                                        <option value="+971">AE +971</option>
                                    </select>
                                
                                <input
                                    type="tel"
                                    maxLength="10"
                                    value={form.phone_number}
                                    onChange={(event) =>
                                        setForm({
                                            ...form,
                                            phone_number: event.target.value,
                                        })
                                    }
                                    placeholder="Enter 10-digit phone number"
                                    required
                                />
                                </div>
                            </label>

                            <label>
                                Address

                                <textarea
                                    rows="3"
                                    value={form.address}
                                    onChange={(event) =>
                                        setForm({
                                            ...form,
                                            address: event.target.value,
                                        })
                                    }
                                    placeholder="Enter address"
                                />
                            </label>

                            <div className="client-form-actions">
                                <button
                                    type="button"
                                    className="client-cancel-button"
                                    onClick={closeModal}
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    className="client-save-button"
                                    disabled={isSaving}
                                >
                                    {isSaving
                                        ? "Saving..."
                                        : editingClient
                                            ? "Save Changes"
                                            : "Add Client"}
                                </button>
                            </div>
                        </form>
                    </section>
                </div>
            )}

            {/* CLIENT DETAILS MODAL */}
            {selectedClient &&(
                <div
                    className="client-details-backdrop"
                    onMouseDown={() => setSelectedClient(null)}
                >
                    <section
                        className="client-details-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="client-details-title"
                        onMouseDown={(event) => event.stopPropagation()}
                    >
                        <div className="client-details-header">
                            <div>
                                <h2 id="client-details-title">Client Details</h2>
                                <p>Complete client and login account information.</p>
                            </div>

                            <button
                                type="button"
                                onClick={() => setSelectedClient(null)}
                                aria-label="Close details"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        <div className="client-details-content">
                            <div className="client-details-section">
                                <h3>Basic Information</h3>

                                <div className="client-detail-item">
                                    <span>Client Name</span>
                                    <strong>{selectedClient.client_name || "-"}</strong>
                                </div>

                                <div className="client-detail-item">
                                    <span>Email Address</span>
                                    <strong>{selectedClient.email || "-"}</strong>
                                </div>

                                <div className="client-detail-item">
                                    <span>Contact Number</span>
                                    <strong>{selectedClient.phone_number || "-"}</strong>
                                </div>

                                <div className="client-detail-item">
                                    <span>Address</span>
                                    <strong>{selectedClient.address || "Not provided"}</strong>
                                </div>
                            </div>

                            <div className="client-details-section">
                                <h3>Login Information</h3>

                                <div className="client-detail-item">
                                    <span>Account Status</span>
                                    <strong>
                                        {selectedClient.has_account
                                            ? "Account Created"
                                            : "Not Created"}
                                    </strong>
                                </div>

                                {selectedClient.has_account && (
                                    <>
                                        <div className="client-detail-item">
                                            <span>Username</span>
                                            <strong>
                                                {selectedClient.account_username || "-"}
                                            </strong>
                                        </div>

                                        <div className="client-detail-item">
                                            <span>Password</span>
                                            <strong>
                                                Secured - not displayed
                                            </strong>
                                        </div>
                                    </>
                                )}
                            </div>
                        </div>

                        <div className="client-details-footer">
                            <button
                                type="button"
                                onClick={() => setSelectedClient(null)}
                            >
                                Close
                            </button>
                        </div>
                    </section>
                </div>
            )}

            {/* CLIENT LOGIN CREDENTIALS MODAL */}
            {credentials && (
                <div className="client-credentials-backdrop">

                    <section
                        className="client-credentials-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="credentials-title"
                    >
                        <div className="credentials-success-icon">
                            <UserPlus size={28} />
                        </div>

                        <h2 id="credentials-title">
                            Client Account Created!
                        </h2>

                        <p className="credentials-subtitle">
                            Share these login credentials with your client.
                        </p>

                        <div className="credentials-details">

                            <label>
                                Client Name <span className="required-star">*</span>

                                <input
                                    type="text"
                                    maxLength="200"
                                    value={form.client_name}
                                    onChange={(event) =>
                                        setForm({
                                            ...form,
                                            client_name: event.target.value,
                                        })
                                    }
                                    required
                                />
                            </label>

                            <label>Client Name</label>
                            <div className="credentials-value">
                                {credentials.clientName}
                            </div>

                            <label>Username</label>

                            <div className="credentials-value">
                                {credentials.username}
                            </div>

                            <label>Temporary Password</label>

                            <div className="credentials-password">

                                <span>
                                    {showCredentialPassword
                                        ? credentials.password
                                        : "•".repeat(credentials.password.length)}
                                </span>

                                <button
                                    type="button"
                                    onClick={() =>
                                        setShowCredentialPassword(
                                            !showCredentialPassword
                                        )
                                    }
                                    aria-label={
                                        showCredentialPassword
                                            ? "Hide password"
                                            : "Show password"
                                    }
                                >
                                    {showCredentialPassword
                                        ? <EyeOff size={18} />
                                        : <Eye size={18} />
                                    }
                                </button>
                            </div>

                        </div>

                        <p className="credentials-warning">
                            Important: This password is displayed only once.
                            Copy and share it securely with your client.
                        </p>

                        {copyMessage && (
                            <p className="credentials-copy-message">
                                {copyMessage}
                            </p>
                        )}

                        <div className="credentials-actions">

                            <button
                                type="button"
                                className="credentials-copy-btn"
                                onClick={handleCopyCredentials}
                            >
                                <Copy size={16} />
                                Copy Credentials
                            </button>

                            <button
                                type="button"
                                className="credentials-done-btn"
                                onClick={() => {
                                    setCredentials(null);
                                    setCopyMessage("");
                                    setShowCredentialPassword(false);
                                }}
                            >
                                Done
                            </button>

                        </div>
                    </section>
                </div>
            )}
            <ToastContainer
                position="top-right"
                autoClose={3000}
                hideProgressBar={false}
                newestOnTop
                closeOnClick
                pauseOnHover
                theme="colored"                
            />
        </section>       
    );
}
