import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { RxCross2 } from "react-icons/rx";
import { MdOutlineDelete, MdOutlineEdit, MdAttachFile } from "react-icons/md";
import { FaPlus, FaArrowRight, FaImage, FaFileLines } from "react-icons/fa6";
import {
  getDatabase,
  push,
  ref,
  set,
  update,
  onValue,
  remove,
} from "firebase/database";
/*
 * Future Firebase Storage setup:
 * Once Firebase Storage billing/bucket is enabled and `storageBucket` is configured
 * in your Firebase app initialization, uncomment the imports below to enable real uploads.
 *
 * Example:
 * import {
 *   getStorage,
 *   ref as storageRef,
 *   uploadBytesResumable,
 *   getDownloadURL,
 * } from "firebase/storage";
 */
import toast, { Toaster } from "react-hot-toast";

// Fallback avatar image used when a user or member does not have a custom photoURL.
const DEFAULT_AVATAR =
  "https://png.pngtree.com/png-clipart/20250821/original/pngtree-boy-avatar-isolated-on-transparent-background-png-image_21653531.png";

/*
 * Feature flag controlling whether attachments are uploaded to Firebase Storage.
 * Keep this `false` while Storage is not provisioned so only safe metadata is stored
 * in Realtime Database. Set to `true` once Storage imports and upload logic are enabled.
 */
const ENABLE_STORAGE_UPLOAD = false;

/**
 * Formats a Date object into a short human-readable date string (e.g., "Dec 23, 2026").
 */
const formatDateLabel = (date = new Date()) =>
  date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

/**
 * Formats a Date object into a 2-digit hour/minute time label (e.g., "10:37 PM").
 */
const formatTimeLabel = (date = new Date()) =>
  date.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
  });

/**
 * Converts raw byte sizes into B, KB, or MB strings for attachment metadata display.
 */
const formatFileSize = (bytes = 0) => {
  if (!bytes) return "0 KB";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

/**
 * Builds in-memory draft attachment objects from a FileList for UI previews.
 * Note: Temporary `blob:` URLs are revoked on removal/submit and are never persisted
 * to Firebase Realtime Database so page reloads do not leave broken links.
 */
const buildDraftAttachments = (fileList, category) => {
  const files = Array.from(fileList || []);
  return files.map((file, idx) => {
    const isImage = category === "image" || file.type.startsWith("image/");
    return {
      id: `att_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 7)}`,
      name: file.name,
      size: file.size,
      type: file.type || "application/octet-stream",
      category: isImage ? "image" : "file",
      previewUrl: isImage ? URL.createObjectURL(file) : "",
      storagePath: "",
      downloadURL: "",
      status: "pending_storage",
      file, // Kept strictly in component memory; stripped before saving to Realtime DB.
    };
  });
};

/**
 * Strips the non-serializable `file` object and ensures `previewUrl` only stores
 * a permanent `downloadURL` (or empty string) before writing to Realtime Database.
 */
const sanitizeAttachmentsForDb = (attachments = []) =>
  attachments.map(({ file: _ignoredFile, ...meta }) => ({
    ...meta,
    previewUrl: meta.downloadURL || "",
  }));

/**
 * Prepares attachment metadata for Realtime Database and serves as the integration
 * point for Firebase Storage uploads once Storage is enabled.
 *
 * Where to plug in the Firebase Storage link / URL later:
 * 1. Initialize `const storage = getStorage();` (or pass a custom bucket URL into
 *    `getStorage(app, "gs://your-project-id.appspot.com")` if using a specific bucket).
 * 2. Create a storage reference using `storageRef(storage, storagePath)`.
 * 3. Upload `item.file` with `uploadBytesResumable(fileRef, item.file)` and await completion.
 * 4. Retrieve the public/authenticated URL via `const downloadURL = await getDownloadURL(fileRef);`.
 * 5. Assign that `downloadURL` to `uploaded.push({ ..., downloadURL, previewUrl: downloadURL })`.
 */
const uploadAttachmentsToFirebaseStorage = async (projectId, attachments = []) => {
  if (!ENABLE_STORAGE_UPLOAD || attachments.length === 0) {
    return sanitizeAttachmentsForDb(attachments);
  }

  // Example: const storage = getStorage();
  // Example with explicit bucket link: const storage = getStorage(undefined, "gs://your-bucket-name.appspot.com");
  const uploaded = [];

  for (const item of attachments) {
    // Preserve already-uploaded attachments during project edits when no new file is selected.
    if (item.downloadURL && !item.file) {
      uploaded.push(item);
      continue;
    }

    // Fallback if an item has no File instance in memory.
    if (!item.file) {
      uploaded.push(sanitizeAttachmentsForDb([item])[0]);
      continue;
    }

    const safeName = item.name.replace(/[^a-zA-Z0-9._-]/g, "_");
    const storagePath = `projects/${projectId}/attachments/${Date.now()}_${safeName}`;

    // Example upload flow (uncomment after enabling Firebase Storage):
    // const fileRef = storageRef(storage, storagePath);
    // const task = uploadBytesResumable(fileRef, item.file);
    // await new Promise((resolve, reject) => {
    //   task.on("state_changed", null, reject, resolve);
    // });
    // const downloadURL = await getDownloadURL(fileRef);

    uploaded.push({
      id: item.id,
      name: item.name,
      size: item.size,
      type: item.type,
      category: item.category,
      storagePath,
      // Replace "" with `downloadURL` from `await getDownloadURL(fileRef)` once enabled.
      downloadURL: "",
      // Replace "" with `downloadURL` so image thumbnails render inside the details modal.
      previewUrl: "",
      status: "uploaded",
    });
  }

  return uploaded;
};

/**
 * Main workspace component for viewing, creating, editing, deleting, and inspecting
 * projects backed by Firebase Realtime Database with owner-based permissions.
 */
const MyProject = () => {
  const db = getDatabase();
  const data = useSelector((state) => state.activeuserinfo.value);
  const navigate = useNavigate();

  // Create project modal and form state.
  const [popup, setPopup] = useState(false);
  const [projectname, setProjectName] = useState("");
  const [projectdescription, setProjectDescription] = useState("");
  const [attachments, setAttachments] = useState([]);
  const [allproject, setAllProject] = useState([]);

  // Edit project modal and draft state (restricted to the project owner).
  const [editingProject, setEditingProject] = useState(null);
  const [editProjectName, setEditProjectName] = useState("");
  const [editProjectDescription, setEditProjectDescription] = useState("");
  const [editSelectedMembers, setEditSelectedMembers] = useState([]);
  const [editMemberInput, setEditMemberInput] = useState("");
  const [showEditMemberPicker, setShowEditMemberPicker] = useState(false);
  const [editAttachments, setEditAttachments] = useState([]);

  // Delete confirmation popup state.
  const [projectToDelete, setProjectToDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Project details ("Open board") popup state.
  const [activeBoardProject, setActiveBoardProject] = useState(null);

  // Attachment preview popup state inside Open board.
  const [previewAttachment, setPreviewAttachment] = useState(null);

  // Member picker and selection state for the Create Project modal.
  const [usersList, setUsersList] = useState([]);
  const [selectedMembers, setSelectedMembers] = useState([]);
  const [memberInput, setMemberInput] = useState("");
  const [showMemberPicker, setShowMemberPicker] = useState(false);

  // Redirect unauthenticated visitors to the login screen.
  useEffect(() => {
    if (data == null) {
      navigate("/login");
    }
  }, [data, navigate]);

  // Subscribe to real-time updates from the `myproject/` node and show newest first.
  useEffect(() => {
    const projectRef = ref(db, "myproject/");
    const unsubscribe = onValue(projectRef, (snapshot) => {
      const arr = [];
      snapshot.forEach((item) => {
        arr.push({ ...item.val(), id: item.key });
      });
      setAllProject(arr.reverse());
    });

    return () => unsubscribe();
  }, [db]);

  // Subscribe to `users/` so existing accounts can be toggled as project members.
  useEffect(() => {
    const usersRef = ref(db, "users/");
    const unsubscribe = onValue(usersRef, (snapshot) => {
      const list = [];
      snapshot.forEach((item) => {
        const val = item.val();
        list.push({
          uid: item.key,
          name: val.displayName || val.name || val.email || "User",
          email: val.email || "",
          photoURL: val.photoURL || DEFAULT_AVATAR,
        });
      });
      setUsersList(list);
    });

    return () => unsubscribe();
  }, [db]);

  /**
   * Checks whether the currently signed-in Redux user created the given project.
   */
  const isProjectOwner = (item) => {
    if (!data) return false;
    if (item.projectownerid && data.uid) {
      return item.projectownerid === data.uid;
    }
    return false;
  };

  /**
   * Resolves the usable URL of an attachment if available.
   */
  const getAttachmentUrl = (att) => att?.downloadURL || att?.previewUrl || "";

  /**
   * Opens an image inside the preview modal or opens a file in a new tab.
   */
  const handleViewAttachment = (att) => {
    const fileUrl = getAttachmentUrl(att);
    if (!fileUrl) {
      toast.error(
        "File preview unavailable. Enable Firebase Storage upload to store and view files.",
      );
      return;
    }

    if (att.category === "image") {
      setPreviewAttachment({ ...att, url: fileUrl });
    } else {
      window.open(fileUrl, "_blank", "noopener,noreferrer");
    }
  };

  /**
   * Triggers a file download if a valid downloadURL/previewUrl exists.
   */
  const handleDownloadAttachment = (att) => {
    const fileUrl = getAttachmentUrl(att);
    if (!fileUrl) {
      toast.error(
        "Download unavailable. Enable Firebase Storage upload to download files.",
      );
      return;
    }

    const link = document.createElement("a");
    link.href = fileUrl;
    link.download = att.name || "download";
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  /**
   * Initializes owner membership and clears draft attachments before opening Create modal.
   */
  const handleCreateProject = () => {
    setSelectedMembers(
      data
        ? [
            {
              uid: data.uid || data.email || "owner",
              name: data.displayName || data.email || "Owner",
              email: data.email || "",
              photoURL: data.photoURL || DEFAULT_AVATAR,
            },
          ]
        : [],
    );
    setAttachments([]);
    setPopup(true);
  };

  /**
   * Appends selected images or files to either Create or Edit draft attachments.
   */
  const handleSelectAttachments = (e, category, isEdit = false) => {
    const drafted = buildDraftAttachments(e.target.files, category);
    if (!drafted.length) return;

    if (isEdit) {
      setEditAttachments((prev) => [...prev, ...drafted]);
    } else {
      setAttachments((prev) => [...prev, ...drafted]);
    }

    toast.success(
      `${drafted.length} ${category === "image" ? "image" : "file"}(s) attached (pending Firebase Storage).`,
    );
    e.target.value = "";
  };

  /**
   * Removes an attachment from draft state and revokes any local object URL.
   */
  const handleRemoveAttachment = (attId, isEdit = false) => {
    const setter = isEdit ? setEditAttachments : setAttachments;
    setter((prev) => {
      const target = prev.find((a) => a.id === attId);
      if (target?.previewUrl?.startsWith("blob:")) {
        URL.revokeObjectURL(target.previewUrl);
      }
      return prev.filter((a) => a.id !== attId);
    });
  };

  /**
   * Toggles a user from the Firebase `users/` list in Create or Edit member selection.
   */
  const toggleMember = (member, isEdit = false) => {
    const setter = isEdit ? setEditSelectedMembers : setSelectedMembers;
    setter((prev) => {
      const exists = prev.some((m) => m.uid === member.uid);
      if (exists) {
        return prev.filter((m) => m.uid !== member.uid);
      }
      return [...prev, member];
    });
  };

  /**
   * Adds a manual member entry by email/identifier after checking for duplicates.
   */
  const handleAddManualMember = (isEdit = false) => {
    const inputVal = isEdit ? editMemberInput : memberInput;
    const trimmed = inputVal.trim();
    if (!trimmed) return;

    const currentMembers = isEdit ? editSelectedMembers : selectedMembers;
    const alreadyAdded = currentMembers.some(
      (m) => m.email.toLowerCase() === trimmed.toLowerCase(),
    );
    if (alreadyAdded) {
      toast.error("Member already added");
      return;
    }

    const newMember = {
      uid: `member_${Date.now()}`,
      name: trimmed.split("@")[0],
      email: trimmed,
      photoURL: DEFAULT_AVATAR,
    };

    if (isEdit) {
      setEditSelectedMembers((prev) => [...prev, newMember]);
      setEditMemberInput("");
    } else {
      setSelectedMembers((prev) => [...prev, newMember]);
      setMemberInput("");
    }
  };

  /**
   * Validates inputs, prepares attachment metadata, and creates a new project record.
   */
  const handleCreate = async () => {
    if (!projectname.trim()) {
      toast.error("Please enter project name");
      return;
    }

    const now = new Date();
    const formattedDate = formatDateLabel(now);
    const formattedTime = formatTimeLabel(now);

    const newProjectRef = push(ref(db, "myproject/"));
    const preparedAttachments = await uploadAttachmentsToFirebaseStorage(
      newProjectRef.key,
      attachments,
    );

    await set(newProjectRef, {
      projecttitle: projectname.trim(),
      projectdescription: projectdescription.trim(),
      projectownerid: data?.uid || "",
      projectownername: data?.displayName || data?.email || "Unknown User",
      projectownerphoto: data?.photoURL || DEFAULT_AVATAR,
      createdAt: formattedDate,
      createdAtTime: formattedTime,
      updatedAt: "",
      updatedAtTime: "",
      members: selectedMembers,
      attachments: preparedAttachments,
    });

    // Clean up local object URLs after persistence completes.
    attachments.forEach((a) => {
      if (a.previewUrl?.startsWith("blob:")) URL.revokeObjectURL(a.previewUrl);
    });

    setProjectName("");
    setProjectDescription("");
    setSelectedMembers([]);
    setAttachments([]);
    setMemberInput("");
    setShowMemberPicker(false);
    setPopup(false);
    toast.success("Project Created");
  };

  /**
   * Opens the Edit modal pre-populated with the selected project's data (owner only).
   */
  const handleOpenEdit = (item) => {
    if (!isProjectOwner(item)) {
      toast.error("Only the project creator can edit this project.");
      return;
    }
    setEditingProject(item);
    setEditProjectName(item.projecttitle || "");
    setEditProjectDescription(item.projectdescription || "");
    setEditSelectedMembers(Array.isArray(item.members) ? item.members : []);
    setEditAttachments(Array.isArray(item.attachments) ? item.attachments : []);
    setEditMemberInput("");
    setShowEditMemberPicker(false);
  };

  /**
   * Persists project edits, records updated timestamps, and syncs open details modal.
   */
  const handleUpdateProject = async () => {
    if (!editingProject) return;
    if (!isProjectOwner(editingProject)) {
      toast.error("Only the project creator can edit this project.");
      return;
    }
    if (!editProjectName.trim()) {
      toast.error("Please enter project name");
      return;
    }

    const now = new Date();
    const updatedDate = formatDateLabel(now);
    const updatedTime = formatTimeLabel(now);

    const preparedAttachments = await uploadAttachmentsToFirebaseStorage(
      editingProject.id,
      editAttachments,
    );

    await update(ref(db, "myproject/" + editingProject.id), {
      projecttitle: editProjectName.trim(),
      projectdescription: editProjectDescription.trim(),
      members: editSelectedMembers,
      attachments: preparedAttachments,
      updatedAt: updatedDate,
      updatedAtTime: updatedTime,
    });

    editAttachments.forEach((a) => {
      if (a.previewUrl?.startsWith("blob:")) URL.revokeObjectURL(a.previewUrl);
    });

    if (activeBoardProject?.id === editingProject.id) {
      setActiveBoardProject((prev) => ({
        ...prev,
        projecttitle: editProjectName.trim(),
        projectdescription: editProjectDescription.trim(),
        members: editSelectedMembers,
        attachments: preparedAttachments,
        updatedAt: updatedDate,
        updatedAtTime: updatedTime,
      }));
    }

    setEditingProject(null);
    setShowEditMemberPicker(false);
    toast.success("Project Updated");
  };

  /**
   * Opens the delete confirmation popup for the selected project (owner only).
   */
  const handleRequestDelete = (item) => {
    if (!isProjectOwner(item)) {
      toast.error("Only the project creator can delete this project.");
      return;
    }
    setProjectToDelete(item);
  };

  /**
   * Deletes a project from Realtime Database if the current user is its owner.
   */
  const handleDelete = async (item) => {
    if (!item) return;
    if (!isProjectOwner(item)) {
      toast.error("Only the project creator can delete this project.");
      setProjectToDelete(null);
      return;
    }

    try {
      setIsDeleting(true);
      await remove(ref(db, "myproject/" + item.id));
      if (activeBoardProject?.id === item.id) {
        setActiveBoardProject(null);
      }
      setProjectToDelete(null);
      toast.success("Project Deleted");
    } catch {
      toast.error("Failed to delete project.");
    } finally {
      setIsDeleting(false);
    }
  };

  /**
   * Opens the project details popup for viewing full metadata, members, and attachments.
   */
  const handleOpenBoard = (item) => {
    setActiveBoardProject(item);
  };

  /**
   * Renders the reusable image/file picker and draft attachment list for Create/Edit modals.
   */
  const renderAttachmentControls = (list, isEdit = false) => (
    <div className="border border-emerald-200 rounded-xl p-3 space-y-2.5 bg-emerald-50/40">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold text-[#1b6e1b]">
          Attachments ({list.length}) — Storage upload paused
        </span>

        <div className="flex items-center gap-2">
          <label className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-emerald-300 text-xs font-medium text-[#228B22] hover:bg-emerald-50 cursor-pointer">
            <FaImage className="text-[11px]" />
            Add Image
            <input
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={(e) => handleSelectAttachments(e, "image", isEdit)}
            />
          </label>

          <label className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-emerald-300 text-xs font-medium text-[#228B22] hover:bg-emerald-50 cursor-pointer">
            <MdAttachFile className="text-sm" />
            Add File
            <input
              type="file"
              multiple
              className="hidden"
              onChange={(e) => handleSelectAttachments(e, "file", isEdit)}
            />
          </label>
        </div>
      </div>

      {list.length > 0 && (
        <div className="space-y-1.5 max-h-32 overflow-y-auto">
          {list.map((att) => (
            <div
              key={att.id}
              className="flex items-center justify-between gap-2 bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs"
            >
              <div className="flex items-center gap-2 min-w-0">
                {att.category === "image" && att.previewUrl ? (
                  <img
                    src={att.previewUrl}
                    alt={att.name}
                    className="w-7 h-7 rounded object-cover shrink-0"
                  />
                ) : (
                  <FaFileLines className="text-[#228B22] shrink-0" />
                )}
                <div className="truncate">
                  <p className="font-medium text-slate-800 truncate">
                    {att.name}
                  </p>
                  <p className="text-[10px] text-slate-400">
                    {formatFileSize(att.size)} •{" "}
                    {att.downloadURL ? "Uploaded" : "Ready for Storage"}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => handleRemoveAttachment(att.id, isEdit)}
                className="text-slate-400 hover:text-red-500 cursor-pointer shrink-0"
                title="Remove attachment"
              >
                <RxCross2 className="text-sm" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  return (
    <div className="min-h-screen w-full bg-linear-to-br from-[#f3f8f3] via-[#f7faf7] to-[#eaf3ea] p-6 sm:p-10 font-sans">
      <Toaster />

      {/* Workspace Header & Primary Create Action */}
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#228B22] tracking-tight">
            Project Workspaces
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Your created projects in one place—inspect full details or start a new one.
          </p>
        </div>

        <button
          onClick={handleCreateProject}
          className="inline-flex items-center justify-center gap-2 py-2.5 px-5 bg-[#228B22] hover:bg-[#1b6e1b] text-white text-sm font-medium rounded-xl shadow-sm hover:shadow transition cursor-pointer"
        >
          <FaPlus className="text-xs" />
          Create project
        </button>
      </div>

      {/* Equal-Height Project Cards Grid */}
      <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {allproject.map((item) => {
          const members = Array.isArray(item.members) ? item.members : [];
          const attachmentsList = Array.isArray(item.attachments)
            ? item.attachments
            : [];
          const imageCount = attachmentsList.filter(
            (a) => a.category === "image",
          ).length;
          const fileCount = attachmentsList.length - imageCount;

          const ownerName =
            item.projectownername || item.projectownerid || "Unknown User";
          const ownerPhoto = item.projectownerphoto || DEFAULT_AVATAR;
          const canEdit = isProjectOwner(item);

          const createdText = item.createdAtTime
            ? `${item.createdAt || "Recently"} • ${item.createdAtTime}`
            : item.createdAt || "Recently";

          const editedText = item.updatedAt
            ? item.updatedAtTime
              ? `${item.updatedAt} • ${item.updatedAtTime}`
              : item.updatedAt
            : null;

          return (
            <div
              key={item.id}
              className="group relative bg-white/95 backdrop-blur border border-[#228B22]/15 rounded-2xl p-6 shadow-sm hover:shadow-xl hover:-translate-y-0.5 hover:border-[#228B22]/35 transition-all duration-200 flex flex-col justify-between h-68 overflow-hidden"
            >
              {/* Top green accent bar */}
              <span className="absolute top-0 left-0 right-0 h-1 bg-linear-to-r from-[#228B22] via-emerald-500 to-lime-500 opacity-80 group-hover:opacity-100 transition-opacity" />

              <div className="overflow-hidden">
                <div className="flex items-start justify-between gap-2">
                  <h2 className="text-lg font-bold text-slate-900 leading-snug line-clamp-1">
                    {item.projecttitle}
                  </h2>

                  {/* Edit and Delete actions are rendered strictly for the project owner. */}
                  <div className="flex items-center gap-1 shrink-0">
                    {canEdit && (
                      <button
                        onClick={() => handleOpenEdit(item)}
                        aria-label="Edit project"
                        title="Edit project"
                        className="text-slate-400 hover:text-[#228B22] hover:bg-emerald-50 transition p-1.5 rounded-lg cursor-pointer"
                      >
                        <MdOutlineEdit className="text-xl" />
                      </button>
                    )}

                    {canEdit && (
                      <button
                        onClick={() => handleRequestDelete(item)}
                        aria-label="Delete project"
                        title="Delete project"
                        className="text-slate-400 hover:text-red-500 hover:bg-red-50 transition p-1.5 rounded-lg cursor-pointer"
                      >
                        <MdOutlineDelete className="text-xl" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Creator badge and read-only indicator for non-owners */}
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                  <div
                    title={`Created by ${ownerName}`}
                    className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-emerald-50/90 border border-[#228B22]/15 max-w-[75%]"
                  >
                    <img
                      src={ownerPhoto}
                      alt={ownerName}
                      className="w-5 h-5 rounded-full object-cover ring-1 ring-[#228B22]/30 shrink-0"
                    />
                    <span className="text-[11px] font-medium text-slate-500 shrink-0">
                      By
                    </span>
                    <span className="text-xs font-semibold text-[#1b6e1b] truncate">
                      {ownerName}
                    </span>
                  </div>

                  {!canEdit && (
                    <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 shrink-0">
                      View only
                    </span>
                  )}
                </div>

                {/* Creation and latest edit timestamps */}
                <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500">
                  <span>Created: {createdText}</span>
                  {editedText && (
                    <span className="text-[#228B22] font-medium">
                      Edited: {editedText}
                    </span>
                  )}
                </div>

                {/* Description clamped to keep card dimensions uniform */}
                <p className="text-sm text-slate-600 mt-2.5 leading-relaxed line-clamp-3 wrap-break-word">
                  {item.projectdescription}
                </p>
              </div>

              {/* Card footer: member avatars, attachment summary, and details trigger */}
              <div className="pt-3 mt-3 border-t border-emerald-100/90 flex items-center justify-between shrink-0">
                <div className="flex items-center gap-2.5">
                  <div className="flex items-center -space-x-2">
                    {members.slice(0, 3).map((member, idx) => (
                      <img
                        key={member.uid || idx}
                        src={member.photoURL || DEFAULT_AVATAR}
                        alt={member.name || "Member"}
                        title={member.name || member.email}
                        className="w-7 h-7 rounded-full object-cover ring-2 ring-white"
                      />
                    ))}
                    {members.length > 3 && (
                      <span className="w-7 h-7 rounded-full bg-emerald-50 text-[#228B22] text-[11px] font-semibold flex items-center justify-center ring-2 ring-white">
                        +{members.length - 3}
                      </span>
                    )}
                  </div>

                  {attachmentsList.length > 0 && (
                    <span className="text-[11px] font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                      {imageCount > 0 ? `${imageCount} img` : ""}
                      {imageCount > 0 && fileCount > 0 ? ", " : ""}
                      {fileCount > 0 ? `${fileCount} file` : ""}
                    </span>
                  )}
                </div>

                <button
                  onClick={() => handleOpenBoard(item)}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#228B22] hover:text-[#145814] transition cursor-pointer"
                >
                  Open board
                  <FaArrowRight className="text-xs transition-transform group-hover:translate-x-0.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Delete Confirmation Popup */}
      {projectToDelete && (
        <div className="w-full h-screen bg-black/50 backdrop-blur-[2px] fixed top-0 left-0 z-50 flex justify-center items-center p-4">
          <div className="relative w-full max-w-105 bg-white rounded-2xl p-6 shadow-2xl border border-red-200 flex flex-col gap-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-red-50 text-red-600 flex items-center justify-center shrink-0">
                  <MdOutlineDelete className="text-2xl" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900">
                    Delete Project?
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    This action cannot be undone.
                  </p>
                </div>
              </div>

              <RxCross2
                onClick={() => !isDeleting && setProjectToDelete(null)}
                className="text-xl text-slate-400 hover:text-slate-700 cursor-pointer shrink-0"
              />
            </div>

            <p className="text-sm text-slate-600 leading-relaxed">
              Are you sure you want to delete{" "}
              <span className="font-semibold text-slate-900">
                "{projectToDelete.projecttitle}"
              </span>
              ?
            </p>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setProjectToDelete(null)}
                className="py-2 px-4 border border-slate-300 text-slate-700 hover:bg-slate-50 text-sm font-medium rounded-xl transition cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                disabled={isDeleting}
                onClick={() => handleDelete(projectToDelete)}
                className="py-2 px-4 bg-red-600 hover:bg-red-700 text-white text-sm font-medium rounded-xl transition cursor-pointer disabled:opacity-50"
              >
                {isDeleting ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create Project Modal */}
      {popup && (
        <div className="w-full h-screen bg-black/50 backdrop-blur-[2px] fixed top-0 left-0 z-50 flex justify-center items-center p-4">
          <div className="relative w-full max-w-125 max-h-[90vh] overflow-y-auto bg-white rounded-2xl p-6 shadow-2xl border border-[#228B22]/20 flex flex-col gap-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#228B22]">
                Create Project
              </h3>
              <RxCross2
                onClick={() => {
                  setPopup(false);
                  setShowMemberPicker(false);
                }}
                className="text-xl text-slate-500 hover:text-slate-800 cursor-pointer"
              />
            </div>

            <input
              value={projectname}
              onChange={(e) => setProjectName(e.target.value)}
              className="border border-slate-300 focus:border-[#228B22] outline-none rounded-xl px-3.5 py-2.5 text-sm"
              type="text"
              placeholder="Project Name"
            />

            <textarea
              value={projectdescription}
              onChange={(e) => setProjectDescription(e.target.value)}
              className="border border-slate-300 focus:border-[#228B22] outline-none rounded-xl px-3.5 py-2.5 text-sm min-h-22.5 resize-none"
              placeholder="Description"
            />

            {renderAttachmentControls(attachments, false)}

            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => setShowMemberPicker((prev) => !prev)}
                className="text-sm font-semibold text-[#228B22] hover:underline cursor-pointer"
              >
                {showMemberPicker ? "Hide Members" : "Add Member"} (
                {selectedMembers.length})
              </button>
            </div>

            {showMemberPicker && (
              <div className="border border-emerald-200 rounded-xl p-3 space-y-3 bg-emerald-50/40 max-h-48 overflow-y-auto">
                <div className="flex gap-2">
                  <input
                    value={memberInput}
                    onChange={(e) => setMemberInput(e.target.value)}
                    type="text"
                    placeholder="Add member email"
                    className="flex-1 border border-slate-300 bg-white rounded-lg px-3 py-1.5 text-xs outline-none focus:border-[#228B22]"
                  />
                  <button
                    type="button"
                    onClick={() => handleAddManualMember(false)}
                    className="px-3 py-1.5 bg-[#228B22] hover:bg-[#1b6e1b] text-white text-xs rounded-lg cursor-pointer"
                  >
                    Add
                  </button>
                </div>

                {usersList.length > 0 && (
                  <div className="space-y-1.5">
                    {usersList.map((user) => {
                      const isSelected = selectedMembers.some(
                        (m) => m.uid === user.uid,
                      );
                      return (
                        <label
                          key={user.uid}
                          className="flex items-center justify-between gap-2 text-xs p-1.5 rounded-lg hover:bg-white cursor-pointer"
                        >
                          <div className="flex items-center gap-2">
                            <img
                              src={user.photoURL || DEFAULT_AVATAR}
                              alt={user.name}
                              className="w-6 h-6 rounded-full object-cover"
                            />
                            <span className="font-medium text-slate-700">
                              {user.name}
                            </span>
                          </div>
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => toggleMember(user, false)}
                            className="accent-[#228B22]"
                          />
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={handleCreate}
              className="py-2.5 px-6 bg-[#228B22] hover:bg-[#1b6e1b] text-white text-sm font-medium rounded-xl transition cursor-pointer"
            >
              Create
            </button>
          </div>
        </div>
      )}

      {/* Edit Project Modal (Owner Only) */}
      {editingProject && (
        <div className="w-full h-screen bg-black/50 backdrop-blur-[2px] fixed top-0 left-0 z-50 flex justify-center items-center p-4">
          <div className="relative w-full max-w-125 max-h-[90vh] overflow-y-auto bg-white rounded-2xl p-6 shadow-2xl border border-[#228B22]/20 flex flex-col gap-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#228B22]">
                Edit Project
              </h3>
              <RxCross2
                onClick={() => {
                  setEditingProject(null);
                  setShowEditMemberPicker(false);
                }}
                className="text-xl text-slate-500 hover:text-slate-800 cursor-pointer"
              />
            </div>

            <input
              value={editProjectName}
              onChange={(e) => setEditProjectName(e.target.value)}
              className="border border-slate-300 focus:border-[#228B22] outline-none rounded-xl px-3.5 py-2.5 text-sm"
              type="text"
              placeholder="Project Name"
            />

            <textarea
              value={editProjectDescription}
              onChange={(e) => setEditProjectDescription(e.target.value)}
              className="border border-slate-300 focus:border-[#228B22] outline-none rounded-xl px-3.5 py-2.5 text-sm min-h-22.5 resize-none"
              placeholder="Description"
            />

            {renderAttachmentControls(editAttachments, true)}

            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => setShowEditMemberPicker((prev) => !prev)}
                className="text-sm font-semibold text-[#228B22] hover:underline cursor-pointer"
              >
                {showEditMemberPicker ? "Hide Members" : "Manage Members"} (
                {editSelectedMembers.length})
              </button>
            </div>

            {showEditMemberPicker && (
              <div className="border border-emerald-200 rounded-xl p-3 space-y-3 bg-emerald-50/40 max-h-48 overflow-y-auto">
                <div className="flex gap-2">
                  <input
                    value={editMemberInput}
                    onChange={(e) => setEditMemberInput(e.target.value)}
                    type="text"
                    placeholder="Add member email"
                    className="flex-1 border border-slate-300 bg-white rounded-lg px-3 py-1.5 text-xs outline-none focus:border-[#228B22]"
                  />
                  <button
                    type="button"
                    onClick={() => handleAddManualMember(true)}
                    className="px-3 py-1.5 bg-[#228B22] hover:bg-[#1b6e1b] text-white text-xs rounded-lg cursor-pointer"
                  >
                    Add
                  </button>
                </div>

                {usersList.length > 0 && (
                  <div className="space-y-1.5">
                    {usersList.map((user) => {
                      const isSelected = editSelectedMembers.some(
                        (m) => m.uid === user.uid,
                      );
                      return (
                        <label
                          key={user.uid}
                          className="flex items-center justify-between gap-2 text-xs p-1.5 rounded-lg hover:bg-white cursor-pointer"
                        >
                          <div className="flex items-center gap-2">
                            <img
                              src={user.photoURL || DEFAULT_AVATAR}
                              alt={user.name}
                              className="w-6 h-6 rounded-full object-cover"
                            />
                            <span className="font-medium text-slate-700">
                              {user.name}
                            </span>
                          </div>
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => toggleMember(user, true)}
                            className="accent-[#228B22]"
                          />
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={handleUpdateProject}
              className="py-2.5 px-6 bg-[#228B22] hover:bg-[#1b6e1b] text-white text-sm font-medium rounded-xl transition cursor-pointer"
            >
              Save Changes
            </button>
          </div>
        </div>
      )}

      {/* Open Board Details Popup */}
      {activeBoardProject && (
        <div className="w-full h-screen bg-black/50 backdrop-blur-[2px] fixed top-0 left-0 z-50 flex justify-center items-center p-4">
          <div className="relative w-full max-w-155 max-h-[85vh] bg-white rounded-2xl p-6 sm:p-7 shadow-2xl border border-[#228B22]/25 flex flex-col overflow-hidden">
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-emerald-100">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-block text-[11px] font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-emerald-50 text-[#228B22]">
                    Project Details
                  </span>
                  {!isProjectOwner(activeBoardProject) && (
                    <span className="inline-block text-[11px] font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600">
                      Read-only
                    </span>
                  )}
                </div>

                <h3 className="text-xl sm:text-2xl font-bold text-slate-900 mt-2">
                  {activeBoardProject.projecttitle}
                </h3>

                <div className="mt-2.5 flex flex-wrap items-center gap-2.5">
                  <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-emerald-50/80 border border-[#228B22]/15">
                    <img
                      src={activeBoardProject.projectownerphoto || DEFAULT_AVATAR}
                      alt={activeBoardProject.projectownername || "Owner"}
                      className="w-5 h-5 rounded-full object-cover"
                    />
                    <span className="text-xs font-medium text-slate-600">
                      Created by{" "}
                      <strong className="text-[#1b6e1b]">
                        {activeBoardProject.projectownername ||
                          activeBoardProject.projectownerid ||
                          "Unknown User"}
                      </strong>
                    </span>
                  </div>
                </div>

                <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                  <span>
                    Created:{" "}
                    {activeBoardProject.createdAtTime
                      ? `${activeBoardProject.createdAt || "Recently"} • ${activeBoardProject.createdAtTime}`
                      : activeBoardProject.createdAt || "Recently"}
                  </span>
                  {activeBoardProject.updatedAt && (
                    <span className="text-[#228B22] font-medium">
                      Last edited:{" "}
                      {activeBoardProject.updatedAtTime
                        ? `${activeBoardProject.updatedAt} • ${activeBoardProject.updatedAtTime}`
                        : activeBoardProject.updatedAt}
                    </span>
                  )}
                </div>
              </div>

              <RxCross2
                onClick={() => setActiveBoardProject(null)}
                className="text-xl text-slate-500 hover:text-slate-800 cursor-pointer shrink-0 mt-1"
              />
            </div>

            <div className="py-5 overflow-y-auto space-y-5">
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#228B22] mb-2">
                  Description
                </h4>
                <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line wrap-break-word">
                  {activeBoardProject.projectdescription ||
                    "No description provided."}
                </p>
              </div>

              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#228B22] mb-2.5">
                  Attachments (
                  {Array.isArray(activeBoardProject.attachments)
                    ? activeBoardProject.attachments.length
                    : 0}
                  )
                </h4>
                {Array.isArray(activeBoardProject.attachments) &&
                activeBoardProject.attachments.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {activeBoardProject.attachments.map((att) => {
                      const fileUrl = getAttachmentUrl(att);
                      return (
                        <div
                          key={att.id}
                          className="flex flex-col gap-2 p-2.5 rounded-xl bg-emerald-50/60 border border-emerald-200/70"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            {att.category === "image" && fileUrl ? (
                              <img
                                src={fileUrl}
                                alt={att.name}
                                onClick={() => handleViewAttachment(att)}
                                className="w-10 h-10 rounded-lg object-cover shrink-0 cursor-pointer hover:opacity-90 transition"
                              />
                            ) : (
                              <div className="w-10 h-10 rounded-lg bg-white border border-emerald-200 flex items-center justify-center text-[#228B22] shrink-0">
                                {att.category === "image" ? (
                                  <FaImage />
                                ) : (
                                  <FaFileLines />
                                )}
                              </div>
                            )}
                            <div className="min-w-0 flex-1">
                              <p className="text-xs font-semibold text-slate-800 truncate">
                                {att.name}
                              </p>
                              <p className="text-[10px] text-slate-500">
                                {formatFileSize(att.size)} •{" "}
                                {fileUrl ? "Available" : "Pending Storage"}
                              </p>
                            </div>
                          </div>

                          {/* View & Download Actions */}
                          <div className="flex items-center justify-end gap-2 pt-1 border-t border-emerald-100">
                            <button
                              type="button"
                              onClick={() => handleViewAttachment(att)}
                              className="px-2.5 py-1 text-[11px] font-medium text-[#228B22] bg-white border border-emerald-200 hover:bg-emerald-50 rounded-lg transition cursor-pointer"
                            >
                              View
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDownloadAttachment(att)}
                              className="px-2.5 py-1 text-[11px] font-medium text-white bg-[#228B22] hover:bg-[#1b6e1b] rounded-lg transition cursor-pointer"
                            >
                              Download
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-xs text-slate-500">
                    No files or images attached yet.
                  </p>
                )}
              </div>

              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#228B22] mb-2.5">
                  Team Members (
                  {Array.isArray(activeBoardProject.members)
                    ? activeBoardProject.members.length
                    : 0}
                  )
                </h4>
                <div className="flex flex-wrap gap-2.5">
                  {(Array.isArray(activeBoardProject.members)
                    ? activeBoardProject.members
                    : []
                  ).map((member, idx) => (
                    <div
                      key={member.uid || idx}
                      className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-50/70 border border-emerald-200/70"
                    >
                      <img
                        src={member.photoURL || DEFAULT_AVATAR}
                        alt={member.name || "Member"}
                        className="w-6 h-6 rounded-full object-cover"
                      />
                      <span className="text-xs font-medium text-slate-800">
                        {member.name || member.email}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-emerald-100 flex items-center justify-end gap-2.5">
              {isProjectOwner(activeBoardProject) && (
                <button
                  type="button"
                  onClick={() => {
                    const target = activeBoardProject;
                    setActiveBoardProject(null);
                    handleOpenEdit(target);
                  }}
                  className="py-2 px-4 border border-[#228B22] text-[#228B22] hover:bg-emerald-50 text-sm font-medium rounded-xl transition cursor-pointer"
                >
                  Edit Project
                </button>
              )}

              <button
                type="button"
                onClick={() => setActiveBoardProject(null)}
                className="py-2 px-5 bg-[#228B22] hover:bg-[#1b6e1b] text-white text-sm font-medium rounded-xl transition cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Attachment Image Preview Modal */}
      {previewAttachment && (
        <div
          onClick={() => setPreviewAttachment(null)}
          className="w-full h-screen bg-black/75 backdrop-blur-xs fixed top-0 left-0 z-60 flex justify-center items-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-3xl w-full bg-white rounded-2xl p-4 shadow-2xl flex flex-col gap-3"
          >
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-200">
              <p className="text-sm font-semibold text-slate-800 truncate">
                {previewAttachment.name}
              </p>
              <RxCross2
                onClick={() => setPreviewAttachment(null)}
                className="text-xl text-slate-500 hover:text-slate-800 cursor-pointer shrink-0"
              />
            </div>

            <div className="flex justify-center bg-slate-100 rounded-xl overflow-hidden max-h-[65vh]">
              <img
                src={previewAttachment.url}
                alt={previewAttachment.name}
                className="max-h-[65vh] w-auto object-contain"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => handleDownloadAttachment(previewAttachment)}
                className="py-1.5 px-4 bg-[#228B22] hover:bg-[#1b6e1b] text-white text-xs font-medium rounded-lg transition cursor-pointer"
              >
                Download
              </button>
              <button
                type="button"
                onClick={() => setPreviewAttachment(null)}
                className="py-1.5 px-4 border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs font-medium rounded-lg transition cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MyProject;