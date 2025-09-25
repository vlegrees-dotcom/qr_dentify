import { useState, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { toast } from "sonner";
import QRCode from "qrcode";
import { Upload, X, User } from "lucide-react";

export default function StudentRegisterPage() {
  const [formData, setFormData] = useState({
    fullName: "",
    lrn: "",
    grade: "",
    section: "",
    studentContactNumber: "",
    guardianContactNumber: "",
  });
  const [selectedPhoto, setSelectedPhoto] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [qrCodeUrl, setQrCodeUrl] = useState("");
  const [studentId, setStudentId] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const registerStudent = useMutation(api.students.registerStudent);
  const generateUploadUrl = useMutation(api.students.generateUploadUrl);

  const handlePhotoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Validate file type
      if (!file.type.startsWith('image/')) {
        toast.error("Please select an image file");
        return;
      }
      
      // Validate file size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        toast.error("Image size must be less than 5MB");
        return;
      }

      setSelectedPhoto(file);
      
      // Create preview
      const reader = new FileReader();
      reader.onload = (e) => {
        setPhotoPreview(e.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const removePhoto = () => {
    setSelectedPhoto(null);
    setPhotoPreview(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      let photoStorageId: string | undefined;

      // Upload photo if selected
      if (selectedPhoto) {
        const uploadUrl = await generateUploadUrl();
        const uploadResult = await fetch(uploadUrl, {
          method: "POST",
          headers: { "Content-Type": selectedPhoto.type },
          body: selectedPhoto,
        });

        if (!uploadResult.ok) {
          throw new Error("Failed to upload photo");
        }

        const { storageId } = await uploadResult.json();
        photoStorageId = storageId;
      }

      const id = await registerStudent({
        fullName: formData.fullName,
        lrn: formData.lrn,
        grade: formData.grade,
        section: formData.section,
        studentContactNumber: formData.studentContactNumber || undefined,
        guardianContactNumber: formData.guardianContactNumber || undefined,
        photoStorageId: photoStorageId as any,
      });

      // Generate QR code with the student ID
      const qrUrl = await QRCode.toDataURL(id);
      setQrCodeUrl(qrUrl);
      setStudentId(id);
      
      toast.success("Student registered successfully!");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Registration failed");
    } finally {
      setIsSubmitting(false);
    }
  };

  const downloadQRCode = () => {
    const link = document.createElement("a");
    link.download = `${formData.fullName}_QR.png`;
    link.href = qrCodeUrl;
    link.click();
  };

  if (qrCodeUrl) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
        <div className="w-full max-w-md">
          <div className="bg-white rounded-2xl shadow-2xl p-8 space-y-6 text-center">
            <h1 className="text-3xl font-bold text-green-600 font-['Poppins']">
              Registration Successful!
            </h1>
            
            <div className="space-y-4">
              <p className="text-slate-600 font-['PT_Sans']">
                {formData.fullName} has been registered successfully.
              </p>
              
              <div className="bg-slate-50 p-4 rounded-lg">
                <img src={qrCodeUrl} alt="QR Code" className="mx-auto mb-4" />
                <p className="text-sm text-slate-500 font-['Source_Code_Pro']">
                  Student ID: {studentId}
                </p>
              </div>

              <button
                onClick={downloadQRCode}
                className="w-full h-12 bg-blue-500 hover:bg-blue-600 text-white font-bold rounded-lg transition-colors"
              >
                Download QR Code
              </button>

              <Link
                to="/"
                className="block w-full h-12 bg-slate-500 hover:bg-slate-600 text-white font-bold rounded-lg transition-colors leading-12 text-center"
              >
                Back to Home
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="bg-white rounded-2xl shadow-2xl p-8">
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold text-slate-900 font-['Poppins']">
              Register Student
            </h1>
            <p className="text-slate-600 mt-2 font-['PT_Sans']">
              Fill out the form to register a new student
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Photo Upload Section */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2 font-['PT_Sans']">
                Student Photo (Optional)
              </label>
              
              {!photoPreview ? (
                <div
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full h-32 border-2 border-dashed border-slate-300 rounded-lg flex flex-col items-center justify-center cursor-pointer hover:border-blue-400 hover:bg-blue-50 transition-colors"
                >
                  <Upload className="h-8 w-8 text-slate-400 mb-2" />
                  <p className="text-sm text-slate-500 font-['PT_Sans']">Click to upload photo</p>
                  <p className="text-xs text-slate-400 font-['PT_Sans']">Max 5MB, JPG/PNG</p>
                </div>
              ) : (
                <div className="relative">
                  <img
                    src={photoPreview}
                    alt="Preview"
                    className="w-full h-32 object-cover rounded-lg"
                  />
                  <button
                    type="button"
                    onClick={removePhoto}
                    className="absolute top-2 right-2 p-1 bg-red-500 text-white rounded-full hover:bg-red-600 transition-colors"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              )}
              
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handlePhotoSelect}
                className="hidden"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1 font-['PT_Sans']">
                Full Name *
              </label>
              <input
                type="text"
                required
                value={formData.fullName}
                onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                className="w-full h-10 px-3 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1 font-['PT_Sans']">
                LRN (Learner Reference Number) *
              </label>
              <input
                type="text"
                required
                value={formData.lrn}
                onChange={(e) => setFormData({ ...formData, lrn: e.target.value })}
                className="w-full h-10 px-3 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1 font-['PT_Sans']">
                  Grade *
                </label>
                <select
                  required
                  value={formData.grade}
                  onChange={(e) => setFormData({ ...formData, grade: e.target.value })}
                  className="w-full h-10 px-3 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Select Grade</option>
                  <option value="7">Grade 7</option>
                  <option value="8">Grade 8</option>
                  <option value="9">Grade 9</option>
                  <option value="10">Grade 10</option>
                  <option value="11">Grade 11</option>
                  <option value="12">Grade 12</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1 font-['PT_Sans']">
                  Section *
                </label>
                <input
                  type="text"
                  required
                  value={formData.section}
                  onChange={(e) => setFormData({ ...formData, section: e.target.value })}
                  className="w-full h-10 px-3 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1 font-['PT_Sans']">
                Student Contact Number
              </label>
              <input
                type="tel"
                value={formData.studentContactNumber}
                onChange={(e) => setFormData({ ...formData, studentContactNumber: e.target.value })}
                className="w-full h-10 px-3 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1 font-['PT_Sans']">
                Guardian Contact Number
              </label>
              <input
                type="tel"
                value={formData.guardianContactNumber}
                onChange={(e) => setFormData({ ...formData, guardianContactNumber: e.target.value })}
                className="w-full h-10 px-3 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full h-12 bg-blue-500 hover:bg-blue-600 disabled:bg-blue-300 text-white font-bold text-lg rounded-lg transition-colors"
            >
              {isSubmitting ? "Registering..." : "Register Student"}
            </button>
          </form>

          <div className="text-center mt-6">
            <Link
              to="/register"
              className="text-blue-500 hover:text-blue-600 font-['PT_Sans']"
            >
              ← Back to Registration Options
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
