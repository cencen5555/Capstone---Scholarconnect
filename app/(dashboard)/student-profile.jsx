import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Alert,
  ActivityIndicator,
  Image,
  StyleSheet,
  Platform,
  Modal,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { useUser } from "../../hooks/useUser";
import { databaseService } from "../../lib/api";
import { Feather, MaterialIcons, Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";

// Professional Blue, Yellow, White Theme
const colors = {
    primary: '#0066CC',
    primaryLight: '#3399FF',
    primaryDark: '#004C99',
    accent: '#FFB800',
    accentLight: '#FFD54F',
    background: '#FFFFFF',
    backgroundLight: '#F0F7FF',
    text: '#1A365D',
    textSecondary: '#4A6FA5',
    textMuted: '#64748B',
    border: '#D4E5F7',
    success: '#28a745',
    error: '#dc3545',
};

export default function StudentProfile() {
  const { logout, user, userProfile } = useUser();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [image, setImage] = useState(null);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    studentId: "",
    major: "",
    graduationYear: "",
    gpa: "",
    bio: "",
    skills: [],
    experience: [],
    education: [],
    projects: [],
    certifications: [],
    linkedin: "",
    github: "",
    portfolio: "",
  });
  const [showResumePreview, setShowResumePreview] = useState(false);

  useEffect(() => {
    loadUserProfile();
  }, [user, userProfile]);

  const loadUserProfile = async () => {
    try {
      setLoading(true);
      const profile = await databaseService.getStudentProfile(user?.email);
      
      if (profile) {
        setFormData({
          name: profile.name || userProfile?.fullName || user?.name || "",
          email: profile.email || user?.email || "",
          phone: profile.phone || userProfile?.phoneNumber || "",
          studentId: profile.studentId || userProfile?.studentId || "",
          major: profile.major || userProfile?.major || "",
          graduationYear: profile.graduationYear || "",
          gpa: profile.gpa || userProfile?.gpa?.toString() || "",
          bio: profile.bio || "",
          skills: Array.isArray(profile.skills) ? profile.skills : [],
          experience: Array.isArray(profile.experience) ? profile.experience : [],
          education: Array.isArray(profile.education) ? profile.education : [],
          projects: Array.isArray(profile.projects) ? profile.projects : [],
          certifications: Array.isArray(profile.certifications) ? profile.certifications : [],
          linkedin: profile.linkedin || "",
          github: profile.github || "",
          portfolio: profile.portfolio || "",
        });
        if (profile.profileImage) setImage(profile.profileImage);
      } else {
        setFormData(prev => ({
          ...prev,
          name: userProfile?.fullName || user?.name || "",
          email: user?.email || "",
          phone: userProfile?.phoneNumber || "",
          studentId: userProfile?.studentId || "",
          major: userProfile?.major || "",
          gpa: userProfile?.gpa?.toString() || "",
        }));
      }
    } catch (error) {
      console.error("Error loading profile:", error);
      Alert.alert("Error", "Failed to load profile");
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleSkillsChange = (text) => {
    const skillsArray = text.split(",").map((skill) => skill.trim()).filter((skill) => skill);
    setFormData((prev) => ({ ...prev, skills: skillsArray }));
  };

  const pickImage = async () => {
    const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (permissionResult.granted === false) {
      Alert.alert("Permission required", "We need camera roll permissions!");
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.5,
    });

    if (!result.canceled) {
      setImage(result.assets[0].uri);
    }
  };

  const handleSaveProfile = async () => {
    try {
      setSaving(true);
      const profileData = {
        ...formData,
        userId: user?.id,
        email: user?.email,
        updatedAt: new Date().toISOString(),
        profileImage: image,
        // Resume data is built from profile fields - no file upload needed
        resumeData: {
          generatedAt: new Date().toISOString(),
          sections: ['summary', 'education', 'skills', 'experience', 'projects', 'certifications']
        }
      };
      await databaseService.updateStudentProfile(profileData);
      Alert.alert("Success", "Profile and resume data updated successfully!");
    } catch (error) {
      console.error("Error saving profile:", error);
      Alert.alert("Error", "Failed to save profile");
    } finally {
      setSaving(false);
    }
  };

  const handleAddExperience = () => {
    setFormData((prev) => ({
      ...prev,
      experience: [...prev.experience, {
        id: Date.now().toString(),
        title: "", company: "", startDate: "", endDate: "", description: "",
      }],
    }));
  };

  const handleUpdateExperience = (id, field, value) => {
    setFormData((prev) => ({
      ...prev,
      experience: prev.experience.map((exp) =>
        exp.id === id ? { ...exp, [field]: value } : exp
      ),
    }));
  };

  const handleRemoveExperience = (id) => {
    setFormData((prev) => ({
      ...prev,
      experience: prev.experience.filter((exp) => exp.id !== id),
    }));
  };

  const handleAddEducation = () => {
    setFormData((prev) => ({
      ...prev,
      education: [...prev.education, {
        id: Date.now().toString(),
        degree: "", institution: "", graduationYear: "", major: "",
      }],
    }));
  };

  const handleUpdateEducation = (id, field, value) => {
    setFormData((prev) => ({
      ...prev,
      education: prev.education.map((edu) =>
        edu.id === id ? { ...edu, [field]: value } : edu
      ),
    }));
  };

  const handleRemoveEducation = (id) => {
    setFormData((prev) => ({
      ...prev,
      education: prev.education.filter((edu) => edu.id !== id),
    }));
  };

  const handleAddProject = () => {
    setFormData((prev) => ({
      ...prev,
      projects: [...prev.projects, {
        id: Date.now().toString(),
        title: "", description: "", technologies: [], githubUrl: "",
      }],
    }));
  };

  const handleUpdateProject = (id, field, value) => {
    setFormData((prev) => ({
      ...prev,
      projects: prev.projects.map((proj) =>
        proj.id === id ? { ...proj, [field]: value } : proj
      ),
    }));
  };

  const handleRemoveProject = (id) => {
    setFormData((prev) => ({
      ...prev,
      projects: prev.projects.filter((proj) => proj.id !== id),
    }));
  };

  const handleAddCertification = () => {
    setFormData((prev) => ({
      ...prev,
      certifications: [...prev.certifications, {
        id: Date.now().toString(),
        name: "", issuer: "", issueDate: "", expiryDate: "", credentialId: "",
      }],
    }));
  };

  const handleUpdateCertification = (id, field, value) => {
    setFormData((prev) => ({
      ...prev,
      certifications: prev.certifications.map((cert) =>
        cert.id === id ? { ...cert, [field]: value } : cert
      ),
    }));
  };

  const handleRemoveCertification = (id) => {
    setFormData((prev) => ({
      ...prev,
      certifications: prev.certifications.filter((cert) => cert.id !== id),
    }));
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <LinearGradient colors={[colors.primary, colors.primaryLight]} style={styles.loadingGradient}>
          <ActivityIndicator size="large" color="#fff" />
          <Text style={styles.loadingText}>Loading your profile...</Text>
        </LinearGradient>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Gradient Header */}
      <LinearGradient
        colors={[colors.primary, colors.primaryLight]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.header}
      >
        <View style={styles.headerContent}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color="#fff" />
          </TouchableOpacity>
          <View style={styles.headerTextContainer}>
            <Text style={styles.headerTitle}>My Profile</Text>
            <Text style={styles.headerSubtitle}>Manage your information</Text>
          </View>
          <TouchableOpacity style={styles.logoutBtn} onPress={logout}>
            <Ionicons name="log-out-outline" size={22} color="#fff" />
          </TouchableOpacity>
        </View>

        {/* Profile Image */}
        <TouchableOpacity onPress={pickImage} style={styles.profileImageWrapper}>
          <View style={styles.profileImageContainer}>
            {image ? (
              <Image source={{ uri: image }} style={styles.profileImage} />
            ) : (
              <View style={styles.profileImagePlaceholder}>
                <Ionicons name="person" size={50} color={colors.primary} />
              </View>
            )}
            <View style={styles.cameraIcon}>
              <Ionicons name="camera" size={16} color="#fff" />
            </View>
          </View>
          <Text style={styles.profileName}>{formData.name || 'Your Name'}</Text>
          <Text style={styles.profileEmail}>{formData.email}</Text>
        </TouchableOpacity>
      </LinearGradient>

      <ScrollView style={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Basic Information */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <LinearGradient colors={[colors.primary, colors.primaryLight]} style={styles.sectionIcon}>
              <Ionicons name="person-outline" size={18} color="#fff" />
            </LinearGradient>
            <Text style={styles.sectionTitle}>Basic Information</Text>
          </View>
          
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Full Name</Text>
            <TextInput
              style={styles.input}
              placeholder="Enter your full name"
              placeholderTextColor="#999"
              value={formData.name}
              onChangeText={(value) => handleInputChange("name", value)}
            />
          </View>
          
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Email</Text>
            <TextInput
              style={[styles.input, styles.disabledInput]}
              value={formData.email}
              editable={false}
            />
          </View>
          
          <View style={styles.rowInputs}>
            <View style={[styles.inputGroup, { flex: 1, marginRight: 10 }]}>
              <Text style={styles.inputLabel}>Phone</Text>
              <TextInput
                style={styles.input}
                placeholder="09123456789"
                placeholderTextColor="#999"
                value={formData.phone}
                onChangeText={(value) => handleInputChange("phone", value)}
                keyboardType="phone-pad"
              />
            </View>
            <View style={[styles.inputGroup, { flex: 1 }]}>
              <Text style={styles.inputLabel}>Student ID</Text>
              <TextInput
                style={styles.input}
                placeholder="2024-00123"
                placeholderTextColor="#999"
                value={formData.studentId}
                onChangeText={(value) => handleInputChange("studentId", value)}
              />
            </View>
          </View>
          
          <View style={styles.rowInputs}>
            <View style={[styles.inputGroup, { flex: 2, marginRight: 10 }]}>
              <Text style={styles.inputLabel}>Major</Text>
              <TextInput
                style={styles.input}
                placeholder="Your major"
                placeholderTextColor="#999"
                value={formData.major}
                onChangeText={(value) => handleInputChange("major", value)}
              />
            </View>
            <View style={[styles.inputGroup, { flex: 1, marginRight: 10 }]}>
              <Text style={styles.inputLabel}>Year</Text>
              <TextInput
                style={styles.input}
                placeholder="2026"
                placeholderTextColor="#999"
                value={formData.graduationYear}
                onChangeText={(value) => handleInputChange("graduationYear", value)}
                keyboardType="numeric"
              />
            </View>
            <View style={[styles.inputGroup, { flex: 1 }]}>
              <Text style={styles.inputLabel}>GPA</Text>
              <TextInput
                style={styles.input}
                placeholder="3.5"
                placeholderTextColor="#999"
                value={formData.gpa}
                onChangeText={(value) => handleInputChange("gpa", value)}
                keyboardType="decimal-pad"
              />
            </View>
          </View>
          
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>About Me</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder="Tell employers about yourself..."
              placeholderTextColor="#999"
              value={formData.bio}
              onChangeText={(value) => handleInputChange("bio", value)}
              multiline
              numberOfLines={4}
            />
          </View>
        </View>

        {/* Skills */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <LinearGradient colors={[colors.primary, colors.primaryLight]} style={styles.sectionIcon}>
              <Ionicons name="code-slash-outline" size={18} color="#fff" />
            </LinearGradient>
            <Text style={styles.sectionTitle}>Skills</Text>
          </View>
          <View style={styles.inputGroup}>
            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder="Enter skills separated by commas (e.g., JavaScript, React, Python)"
              placeholderTextColor="#999"
              value={formData.skills.join(", ")}
              onChangeText={handleSkillsChange}
              multiline
            />
          </View>
          {formData.skills.length > 0 && (
            <View style={styles.skillsContainer}>
              {formData.skills.map((skill, index) => (
                <LinearGradient
                  key={index}
                  colors={[colors.primary, colors.primaryLight]}
                  style={styles.skillTag}
                >
                  <Text style={styles.skillText}>{skill}</Text>
                </LinearGradient>
              ))}
            </View>
          )}
        </View>

        {/* Experience */}
        <View style={styles.section}>
          <View style={styles.sectionHeaderWithButton}>
            <View style={styles.sectionHeader}>
              <LinearGradient colors={[colors.primary, colors.primaryLight]} style={styles.sectionIcon}>
                <Ionicons name="briefcase-outline" size={18} color="#fff" />
              </LinearGradient>
              <Text style={styles.sectionTitle}>Experience</Text>
            </View>
            <TouchableOpacity onPress={handleAddExperience} style={styles.addButton}>
              <Ionicons name="add" size={18} color={colors.primary} />
              <Text style={styles.addButtonText}>Add</Text>
            </TouchableOpacity>
          </View>
          
          {formData.experience.map((exp) => (
            <View key={exp.id} style={styles.card}>
              <View style={styles.cardHeader}>
                <Text style={styles.cardTitle}>Experience</Text>
                <TouchableOpacity onPress={() => handleRemoveExperience(exp.id)}>
                  <Ionicons name="trash-outline" size={18} color="#dc3545" />
                </TouchableOpacity>
              </View>
              <TextInput style={styles.cardInput} placeholder="Job Title" placeholderTextColor="#999"
                value={exp.title} onChangeText={(v) => handleUpdateExperience(exp.id, "title", v)} />
              <TextInput style={styles.cardInput} placeholder="Company" placeholderTextColor="#999"
                value={exp.company} onChangeText={(v) => handleUpdateExperience(exp.id, "company", v)} />
              <View style={styles.rowInputs}>
                <TextInput style={[styles.cardInput, { flex: 1, marginRight: 10 }]} placeholder="Start Date" placeholderTextColor="#999"
                  value={exp.startDate} onChangeText={(v) => handleUpdateExperience(exp.id, "startDate", v)} />
                <TextInput style={[styles.cardInput, { flex: 1 }]} placeholder="End Date" placeholderTextColor="#999"
                  value={exp.endDate} onChangeText={(v) => handleUpdateExperience(exp.id, "endDate", v)} />
              </View>
              <TextInput style={[styles.cardInput, styles.textArea]} placeholder="Description" placeholderTextColor="#999"
                value={exp.description} onChangeText={(v) => handleUpdateExperience(exp.id, "description", v)} multiline />
            </View>
          ))}
        </View>

        {/* Education */}
        <View style={styles.section}>
          <View style={styles.sectionHeaderWithButton}>
            <View style={styles.sectionHeader}>
              <LinearGradient colors={[colors.primary, colors.primaryLight]} style={styles.sectionIcon}>
                <Ionicons name="school-outline" size={18} color="#fff" />
              </LinearGradient>
              <Text style={styles.sectionTitle}>Education</Text>
            </View>
            <TouchableOpacity onPress={handleAddEducation} style={styles.addButton}>
              <Ionicons name="add" size={18} color={colors.primary} />
              <Text style={styles.addButtonText}>Add</Text>
            </TouchableOpacity>
          </View>
          
          {formData.education.map((edu) => (
            <View key={edu.id} style={styles.card}>
              <View style={styles.cardHeader}>
                <Text style={styles.cardTitle}>Education</Text>
                <TouchableOpacity onPress={() => handleRemoveEducation(edu.id)}>
                  <Ionicons name="trash-outline" size={18} color="#dc3545" />
                </TouchableOpacity>
              </View>
              <TextInput style={styles.cardInput} placeholder="Degree" placeholderTextColor="#999"
                value={edu.degree} onChangeText={(v) => handleUpdateEducation(edu.id, "degree", v)} />
              <TextInput style={styles.cardInput} placeholder="Institution" placeholderTextColor="#999"
                value={edu.institution} onChangeText={(v) => handleUpdateEducation(edu.id, "institution", v)} />
              <View style={styles.rowInputs}>
                <TextInput style={[styles.cardInput, { flex: 1, marginRight: 10 }]} placeholder="Major" placeholderTextColor="#999"
                  value={edu.major} onChangeText={(v) => handleUpdateEducation(edu.id, "major", v)} />
                <TextInput style={[styles.cardInput, { flex: 1 }]} placeholder="Year" placeholderTextColor="#999"
                  value={edu.graduationYear} onChangeText={(v) => handleUpdateEducation(edu.id, "graduationYear", v)} />
              </View>
            </View>
          ))}
        </View>

        {/* Projects */}
        <View style={styles.section}>
          <View style={styles.sectionHeaderWithButton}>
            <View style={styles.sectionHeader}>
              <LinearGradient colors={[colors.primary, colors.primaryLight]} style={styles.sectionIcon}>
                <Ionicons name="folder-outline" size={18} color="#fff" />
              </LinearGradient>
              <Text style={styles.sectionTitle}>Projects</Text>
            </View>
            <TouchableOpacity onPress={handleAddProject} style={styles.addButton}>
              <Ionicons name="add" size={18} color={colors.primary} />
              <Text style={styles.addButtonText}>Add</Text>
            </TouchableOpacity>
          </View>
          
          {formData.projects.map((proj) => (
            <View key={proj.id} style={styles.card}>
              <View style={styles.cardHeader}>
                <Text style={styles.cardTitle}>Project</Text>
                <TouchableOpacity onPress={() => handleRemoveProject(proj.id)}>
                  <Ionicons name="trash-outline" size={18} color="#dc3545" />
                </TouchableOpacity>
              </View>
              <TextInput style={styles.cardInput} placeholder="Project Title" placeholderTextColor="#999"
                value={proj.title} onChangeText={(v) => handleUpdateProject(proj.id, "title", v)} />
              <TextInput style={[styles.cardInput, styles.textArea]} placeholder="Description" placeholderTextColor="#999"
                value={proj.description} onChangeText={(v) => handleUpdateProject(proj.id, "description", v)} multiline />
              <TextInput style={styles.cardInput} placeholder="Technologies (comma separated)" placeholderTextColor="#999"
                value={proj.technologies?.join(", ") || ""} 
                onChangeText={(v) => handleUpdateProject(proj.id, "technologies", v.split(",").map(t => t.trim()).filter(t => t))} />
              <TextInput style={styles.cardInput} placeholder="GitHub URL" placeholderTextColor="#999"
                value={proj.githubUrl} onChangeText={(v) => handleUpdateProject(proj.id, "githubUrl", v)} />
            </View>
          ))}
        </View>

        {/* Social Links */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <LinearGradient colors={[colors.primary, colors.primaryLight]} style={styles.sectionIcon}>
              <Ionicons name="link-outline" size={18} color="#fff" />
            </LinearGradient>
            <Text style={styles.sectionTitle}>Social Links</Text>
          </View>
          
          <View style={styles.inputGroup}>
            <View style={styles.socialInputRow}>
              <Ionicons name="logo-linkedin" size={20} color="#0077B5" />
              <TextInput
                style={[styles.input, { flex: 1, marginLeft: 10 }]}
                placeholder="LinkedIn URL"
                placeholderTextColor="#999"
                value={formData.linkedin}
                onChangeText={(v) => handleInputChange("linkedin", v)}
              />
            </View>
          </View>
          
          <View style={styles.inputGroup}>
            <View style={styles.socialInputRow}>
              <Ionicons name="logo-github" size={20} color="#333" />
              <TextInput
                style={[styles.input, { flex: 1, marginLeft: 10 }]}
                placeholder="GitHub URL"
                placeholderTextColor="#999"
                value={formData.github}
                onChangeText={(v) => handleInputChange("github", v)}
              />
            </View>
          </View>
          
          <View style={styles.inputGroup}>
            <View style={styles.socialInputRow}>
              <Ionicons name="globe-outline" size={20} color={colors.primary} />
              <TextInput
                style={[styles.input, { flex: 1, marginLeft: 10 }]}
                placeholder="Portfolio URL"
                placeholderTextColor="#999"
                value={formData.portfolio}
                onChangeText={(v) => handleInputChange("portfolio", v)}
              />
            </View>
          </View>
        </View>

        {/* Certifications */}
        <View style={styles.section}>
          <View style={styles.sectionHeaderWithButton}>
            <View style={styles.sectionHeader}>
              <LinearGradient colors={[colors.primary, colors.primaryLight]} style={styles.sectionIcon}>
                <Ionicons name="ribbon-outline" size={18} color="#fff" />
              </LinearGradient>
              <Text style={styles.sectionTitle}>Certifications & Training</Text>
            </View>
            <TouchableOpacity onPress={handleAddCertification} style={styles.addButton}>
              <Ionicons name="add" size={18} color={colors.primary} />
              <Text style={styles.addButtonText}>Add</Text>
            </TouchableOpacity>
          </View>
          
          {formData.certifications.length === 0 && (
            <Text style={styles.emptyText}>Add your certifications and training courses</Text>
          )}
          
          {formData.certifications.map((cert) => (
            <View key={cert.id} style={styles.card}>
              <View style={styles.cardHeader}>
                <Text style={styles.cardTitle}>Certification</Text>
                <TouchableOpacity onPress={() => handleRemoveCertification(cert.id)}>
                  <Ionicons name="trash-outline" size={18} color="#dc3545" />
                </TouchableOpacity>
              </View>
              <TextInput style={styles.cardInput} placeholder="Certification Name" placeholderTextColor="#999"
                value={cert.name} onChangeText={(v) => handleUpdateCertification(cert.id, "name", v)} />
              <TextInput style={styles.cardInput} placeholder="Issuing Organization" placeholderTextColor="#999"
                value={cert.issuer} onChangeText={(v) => handleUpdateCertification(cert.id, "issuer", v)} />
              <View style={styles.rowInputs}>
                <TextInput style={[styles.cardInput, { flex: 1, marginRight: 10 }]} placeholder="Issue Date" placeholderTextColor="#999"
                  value={cert.issueDate} onChangeText={(v) => handleUpdateCertification(cert.id, "issueDate", v)} />
                <TextInput style={[styles.cardInput, { flex: 1 }]} placeholder="Expiry Date (Optional)" placeholderTextColor="#999"
                  value={cert.expiryDate} onChangeText={(v) => handleUpdateCertification(cert.id, "expiryDate", v)} />
              </View>
              <TextInput style={styles.cardInput} placeholder="Credential ID (Optional)" placeholderTextColor="#999"
                value={cert.credentialId} onChangeText={(v) => handleUpdateCertification(cert.id, "credentialId", v)} />
            </View>
          ))}
        </View>

        {/* Generated Resume Preview */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <LinearGradient colors={[colors.primary, colors.primaryLight]} style={styles.sectionIcon}>
              <Ionicons name="document-text-outline" size={18} color="#fff" />
            </LinearGradient>
            <Text style={styles.sectionTitle}>Generated Resume</Text>
          </View>
          
          <Text style={styles.resumeInfoText}>
            Your resume is automatically generated from the information you provide above. 
            Click the button below to preview your professional resume.
          </Text>
          
          <TouchableOpacity 
            style={styles.previewResumeButton}
            onPress={() => setShowResumePreview(true)}
          >
            <LinearGradient
              colors={[colors.accent, colors.accentLight]}
              style={styles.previewResumeGradient}
            >
              <Ionicons name="eye-outline" size={22} color={colors.text} />
              <Text style={[styles.previewResumeText, { color: colors.text }]}>Preview Generated Resume</Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>

        {/* Action Buttons */}
        <View style={styles.actionButtonsContainer}>
          <TouchableOpacity onPress={handleSaveProfile} disabled={saving}>
            <LinearGradient
              colors={saving ? ['#999', '#777'] : [colors.primary, colors.primaryLight]}
              style={styles.saveButton}
            >
              {saving ? (
                <>
                  <ActivityIndicator color="#fff" size="small" />
                  <Text style={styles.saveButtonText}>Saving...</Text>
                </>
              ) : (
                <>
                  <Ionicons name="checkmark-circle" size={22} color="#fff" />
                  <Text style={styles.saveButtonText}>Save Profile</Text>
                </>
              )}
            </LinearGradient>
          </TouchableOpacity>
          
          <TouchableOpacity style={styles.cancelButton} onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={20} color="#666" />
            <Text style={styles.cancelButtonText}>Back to Dashboard</Text>
          </TouchableOpacity>
        </View>
        
        <View style={{ height: 40 }} />
      </ScrollView>

      {/* Resume Preview Modal */}
      <Modal
        visible={showResumePreview}
        animationType="slide"
        onRequestClose={() => setShowResumePreview(false)}
      >
        <View style={styles.resumeModalContainer}>
          <LinearGradient
            colors={[colors.primary, colors.primaryLight]}
            style={styles.resumeModalHeader}
          >
            <TouchableOpacity 
              onPress={() => setShowResumePreview(false)} 
              style={styles.resumeModalClose}
            >
              <Ionicons name="close" size={24} color="#fff" />
            </TouchableOpacity>
            <Text style={styles.resumeModalTitle}>Your Resume</Text>
            <View style={{ width: 40 }} />
          </LinearGradient>
          
          <ScrollView style={styles.resumeContent} showsVerticalScrollIndicator={false}>
            {/* Resume Header */}
            <View style={styles.resumeHeader}>
              <Text style={styles.resumeName}>{formData.name || 'Your Name'}</Text>
              <Text style={styles.resumeMajor}>{formData.major || 'Your Major'}</Text>
              
              <View style={styles.resumeContactRow}>
                {formData.email && (
                  <View style={styles.resumeContactItem}>
                    <Ionicons name="mail-outline" size={14} color={colors.primary} />
                    <Text style={styles.resumeContactText}>{formData.email}</Text>
                  </View>
                )}
                {formData.phone && (
                  <View style={styles.resumeContactItem}>
                    <Ionicons name="call-outline" size={14} color={colors.primary} />
                    <Text style={styles.resumeContactText}>{formData.phone}</Text>
                  </View>
                )}
              </View>
              
              <View style={styles.resumeContactRow}>
                {formData.linkedin && (
                  <View style={styles.resumeContactItem}>
                    <Ionicons name="logo-linkedin" size={14} color="#0077B5" />
                    <Text style={styles.resumeContactText}>LinkedIn</Text>
                  </View>
                )}
                {formData.github && (
                  <View style={styles.resumeContactItem}>
                    <Ionicons name="logo-github" size={14} color="#333" />
                    <Text style={styles.resumeContactText}>GitHub</Text>
                  </View>
                )}
                {formData.portfolio && (
                  <View style={styles.resumeContactItem}>
                    <Ionicons name="globe-outline" size={14} color={colors.primary} />
                    <Text style={styles.resumeContactText}>Portfolio</Text>
                  </View>
                )}
              </View>
            </View>

            {/* Professional Summary */}
            {formData.bio && (
              <View style={styles.resumeSection}>
                <Text style={styles.resumeSectionTitle}>Professional Summary</Text>
                <View style={styles.resumeDivider} />
                <Text style={styles.resumeText}>{formData.bio}</Text>
              </View>
            )}

            {/* Education */}
            {formData.education.length > 0 && (
              <View style={styles.resumeSection}>
                <Text style={styles.resumeSectionTitle}>Education</Text>
                <View style={styles.resumeDivider} />
                {formData.education.map((edu, index) => (
                  <View key={edu.id || index} style={styles.resumeItem}>
                    <Text style={styles.resumeItemTitle}>{edu.degree || 'Degree'}</Text>
                    <Text style={styles.resumeItemSubtitle}>{edu.institution || 'Institution'}</Text>
                    <View style={styles.resumeItemMeta}>
                      {edu.major && <Text style={styles.resumeItemMetaText}>{edu.major}</Text>}
                      {edu.graduationYear && <Text style={styles.resumeItemMetaText}>Class of {edu.graduationYear}</Text>}
                    </View>
                  </View>
                ))}
              </View>
            )}

            {/* Current Education from Basic Info */}
            {formData.major && formData.education.length === 0 && (
              <View style={styles.resumeSection}>
                <Text style={styles.resumeSectionTitle}>Education</Text>
                <View style={styles.resumeDivider} />
                <View style={styles.resumeItem}>
                  <Text style={styles.resumeItemTitle}>{formData.major}</Text>
                  <Text style={styles.resumeItemSubtitle}>Adventist University of the Philippines</Text>
                  {formData.graduationYear && (
                    <Text style={styles.resumeItemMetaText}>Expected Graduation: {formData.graduationYear}</Text>
                  )}
                  {formData.gpa && (
                    <Text style={styles.resumeItemMetaText}>GPA: {formData.gpa}</Text>
                  )}
                </View>
              </View>
            )}

            {/* Skills */}
            {formData.skills.length > 0 && (
              <View style={styles.resumeSection}>
                <Text style={styles.resumeSectionTitle}>Skills</Text>
                <View style={styles.resumeDivider} />
                <View style={styles.resumeSkillsContainer}>
                  {formData.skills.map((skill, index) => (
                    <View key={index} style={styles.resumeSkillTag}>
                      <Text style={styles.resumeSkillText}>{skill}</Text>
                    </View>
                  ))}
                </View>
              </View>
            )}

            {/* Experience */}
            {formData.experience.length > 0 && (
              <View style={styles.resumeSection}>
                <Text style={styles.resumeSectionTitle}>Work Experience</Text>
                <View style={styles.resumeDivider} />
                {formData.experience.map((exp, index) => (
                  <View key={exp.id || index} style={styles.resumeItem}>
                    <Text style={styles.resumeItemTitle}>{exp.title || 'Job Title'}</Text>
                    <Text style={styles.resumeItemSubtitle}>{exp.company || 'Company'}</Text>
                    <Text style={styles.resumeItemDate}>
                      {exp.startDate || 'Start'} - {exp.endDate || 'Present'}
                    </Text>
                    {exp.description && (
                      <Text style={styles.resumeText}>{exp.description}</Text>
                    )}
                  </View>
                ))}
              </View>
            )}

            {/* Projects */}
            {formData.projects.length > 0 && (
              <View style={styles.resumeSection}>
                <Text style={styles.resumeSectionTitle}>Projects</Text>
                <View style={styles.resumeDivider} />
                {formData.projects.map((proj, index) => (
                  <View key={proj.id || index} style={styles.resumeItem}>
                    <Text style={styles.resumeItemTitle}>{proj.title || 'Project Title'}</Text>
                    {proj.technologies && proj.technologies.length > 0 && (
                      <Text style={styles.resumeItemTech}>
                        Technologies: {proj.technologies.join(', ')}
                      </Text>
                    )}
                    {proj.description && (
                      <Text style={styles.resumeText}>{proj.description}</Text>
                    )}
                  </View>
                ))}
              </View>
            )}

            {/* Certifications */}
            {formData.certifications.length > 0 && (
              <View style={styles.resumeSection}>
                <Text style={styles.resumeSectionTitle}>Certifications & Training</Text>
                <View style={styles.resumeDivider} />
                {formData.certifications.map((cert, index) => (
                  <View key={cert.id || index} style={styles.resumeItem}>
                    <Text style={styles.resumeItemTitle}>{cert.name || 'Certification'}</Text>
                    <Text style={styles.resumeItemSubtitle}>{cert.issuer || 'Issuing Organization'}</Text>
                    <View style={styles.resumeItemMeta}>
                      {cert.issueDate && <Text style={styles.resumeItemMetaText}>Issued: {cert.issueDate}</Text>}
                      {cert.credentialId && <Text style={styles.resumeItemMetaText}>ID: {cert.credentialId}</Text>}
                    </View>
                  </View>
                ))}
              </View>
            )}

            <View style={{ height: 30 }} />
          </ScrollView>
          
          <View style={styles.resumeModalFooter}>
            <TouchableOpacity 
              style={styles.resumeCloseButton}
              onPress={() => setShowResumePreview(false)}
            >
              <Text style={styles.resumeCloseButtonText}>Close Preview</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.backgroundLight,
  },
  loadingContainer: {
    flex: 1,
  },
  loadingGradient: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#fff',
  },
  header: {
    paddingTop: Platform.OS === 'ios' ? 50 : 30,
    paddingHorizontal: 20,
    paddingBottom: 30,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  headerTextContainer: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#fff',
  },
  headerSubtitle: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.8)',
    marginTop: 2,
  },
  logoutBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  profileImageWrapper: {
    alignItems: 'center',
  },
  profileImageContainer: {
    position: 'relative',
    marginBottom: 12,
  },
  profileImage: {
    width: 100,
    height: 100,
    borderRadius: 50,
    borderWidth: 4,
    borderColor: 'rgba(255,255,255,0.5)',
  },
  profileImagePlaceholder: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 4,
    borderColor: 'rgba(255,255,255,0.5)',
  },
  cameraIcon: {
    position: 'absolute',
    bottom: 2,
    right: 2,
    backgroundColor: colors.primary,
    borderRadius: 14,
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#fff',
  },
  profileName: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
  },
  profileEmail: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.8)',
    marginTop: 2,
  },
  scrollContent: {
    flex: 1,
    padding: 16,
    marginTop: -10,
  },
  section: {
    backgroundColor: '#fff',
    padding: 20,
    marginBottom: 12,
    borderRadius: 20,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 3,
    borderWidth: 1,
    borderColor: colors.border,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionHeaderWithButton: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: colors.text,
  },
  inputGroup: {
    marginBottom: 12,
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 6,
    marginLeft: 4,
  },
  input: {
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: 12,
    padding: 14,
    fontSize: 15,
    backgroundColor: colors.backgroundLight,
    color: colors.text,
  },
  disabledInput: {
    backgroundColor: '#e9ecef',
    color: '#666',
  },
  textArea: {
    height: 90,
    textAlignVertical: 'top',
  },
  rowInputs: {
    flexDirection: 'row',
  },
  skillsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 8,
  },
  skillTag: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    marginRight: 8,
    marginBottom: 8,
  },
  skillText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '600',
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 8,
    backgroundColor: colors.backgroundLight,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.primary,
  },
  addButtonText: {
    color: colors.primary,
    marginLeft: 4,
    fontWeight: '600',
    fontSize: 14,
  },
  card: {
    backgroundColor: '#f8f9fa',
    padding: 16,
    borderRadius: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e9ecef',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  cardTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.primary,
  },
  cardInput: {
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 10,
    padding: 12,
    fontSize: 14,
    backgroundColor: '#fff',
    marginBottom: 10,
  },
  socialInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  resumeUpload: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 30,
    borderWidth: 2,
    borderColor: colors.primary,
    borderStyle: 'dashed',
    borderRadius: 16,
    backgroundColor: colors.backgroundLight,
  },
  resumeUploadTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.primary,
    marginTop: 12,
  },
  resumeUploadSubtitle: {
    fontSize: 13,
    color: '#999',
    marginTop: 4,
  },
  actionButtonsContainer: {
    padding: 4,
    gap: 12,
  },
  saveButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 14,
    gap: 8,
  },
  saveButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  cancelButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#dee2e6',
    backgroundColor: '#fff',
    gap: 8,
  },
  cancelButtonText: {
    color: '#666',
    fontSize: 16,
    fontWeight: '600',
  },
  emptyText: {
    color: '#999',
    fontSize: 14,
    textAlign: 'center',
    paddingVertical: 20,
  },
  resumeInfoText: {
    color: '#666',
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 16,
  },
  previewResumeButton: {
    borderRadius: 14,
    overflow: 'hidden',
  },
  previewResumeGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    gap: 10,
  },
  previewResumeText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  // Resume Modal Styles
  resumeModalContainer: {
    flex: 1,
    backgroundColor: '#f5f7fa',
  },
  resumeModalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: Platform.OS === 'ios' ? 50 : 30,
    paddingBottom: 16,
    paddingHorizontal: 16,
  },
  resumeModalClose: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  resumeModalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
  },
  resumeContent: {
    flex: 1,
    padding: 20,
  },
  resumeHeader: {
    backgroundColor: '#fff',
    padding: 24,
    borderRadius: 16,
    marginBottom: 16,
    alignItems: 'center',
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 3,
  },
  resumeName: {
    fontSize: 26,
    fontWeight: 'bold',
    color: colors.text,
    marginBottom: 4,
  },
  resumeMajor: {
    fontSize: 16,
    color: colors.primary,
    fontWeight: '600',
    marginBottom: 16,
  },
  resumeContactRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 16,
    marginBottom: 8,
  },
  resumeContactItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  resumeContactText: {
    fontSize: 13,
    color: '#666',
  },
  resumeSection: {
    backgroundColor: '#fff',
    padding: 20,
    borderRadius: 16,
    marginBottom: 12,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 2,
  },
  resumeSectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: colors.text,
    marginBottom: 8,
  },
  resumeDivider: {
    height: 3,
    width: 40,
    backgroundColor: colors.accent,
    borderRadius: 2,
    marginBottom: 16,
  },
  resumeText: {
    fontSize: 14,
    color: '#555',
    lineHeight: 22,
  },
  resumeItem: {
    marginBottom: 16,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  resumeItemTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: colors.text,
    marginBottom: 2,
  },
  resumeItemSubtitle: {
    fontSize: 14,
    color: colors.primary,
    fontWeight: '500',
    marginBottom: 4,
  },
  resumeItemDate: {
    fontSize: 13,
    color: '#888',
    marginBottom: 8,
  },
  resumeItemMeta: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginTop: 4,
  },
  resumeItemMetaText: {
    fontSize: 13,
    color: '#666',
  },
  resumeItemTech: {
    fontSize: 13,
    color: colors.primary,
    fontStyle: 'italic',
    marginBottom: 6,
  },
  resumeSkillsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  resumeSkillTag: {
    backgroundColor: colors.backgroundLight,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.primary,
  },
  resumeSkillText: {
    color: colors.primary,
    fontSize: 13,
    fontWeight: '500',
  },
  resumeModalFooter: {
    padding: 16,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#eee',
  },
  resumeCloseButton: {
    backgroundColor: colors.primary,
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  resumeCloseButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
