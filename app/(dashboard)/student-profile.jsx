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
import { databaseService, scholarshipService } from "../../lib/api";
import { Feather, MaterialIcons, Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";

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
    // Scholarship application fields
    birthday: "",
    gender: "",
    permanentAddress: "",
    religion: "",
    isBaptized: "",
    numberOfUnits: "",
    yearLevel: "",
  });
  const [showResumePreview, setShowResumePreview] = useState(false);
  const [generatingPdf, setGeneratingPdf] = useState(false);
  const [scholarshipApplication, setScholarshipApplication] = useState(null);
  const [showReligionModal, setShowReligionModal] = useState(false);
  const [showCourseModal, setShowCourseModal] = useState(false);
  const [otherReligion, setOtherReligion] = useState('');

  // Religion options
  const religionOptions = [
    'Roman Catholic',
    'Pentecostal',
    'Evangelical',
    'Baptist',
    'Adventist',
    'Islam',
    'Iglesia ni Cristo',
    'Buddha',
    'Others'
  ];

  // Course options grouped by college
  const courseOptions = [
    { label: '— CAH (College of Arts and Humanities) —', value: '', isHeader: true },
    { label: 'Development Communication', value: 'Development Communication' },
    { label: 'Language', value: 'Language' },
    { label: 'Fine Arts', value: 'Fine Arts' },
    { label: 'History', value: 'History' },
    { label: 'Music', value: 'Music' },
    { label: 'Psychology', value: 'Psychology' },
    { label: '— COB (College of Business) —', value: '', isHeader: true },
    { label: 'Bachelor of Science in Accountancy', value: 'Bachelor of Science in Accountancy' },
    { label: 'Bachelor of Science in Accounting Information System', value: 'Bachelor of Science in Accounting Information System' },
    { label: 'Bachelor of Science in Business Administration', value: 'Bachelor of Science in Business Administration' },
    { label: 'Bachelor of Science in Information Technology', value: 'Bachelor of Science in Information Technology' },
    { label: 'Associate in Computer Technology', value: 'Associate in Computer Technology' },
    { label: 'Bachelor of Science in Office Administration', value: 'Bachelor of Science in Office Administration' },
    { label: '— COD (College of Dentistry) —', value: '', isHeader: true },
    { label: 'Dentistry', value: 'Dentistry' },
    { label: '— CTE (College of Teacher Education) —', value: '', isHeader: true },
    { label: 'Bachelor of Elementary Education', value: 'Bachelor of Elementary Education' },
    { label: 'Bachelor of Early Childhood Education', value: 'Bachelor of Early Childhood Education' },
    { label: 'Bachelor of Special Needs Education', value: 'Bachelor of Special Needs Education' },
    { label: 'Bachelor of Secondary Education', value: 'Bachelor of Secondary Education' },
    { label: 'Bachelor of Physical Education', value: 'Bachelor of Physical Education' },
    { label: '— COH (College of Health) —', value: '', isHeader: true },
    { label: 'Bachelor of Science in Medical Laboratory Science', value: 'Bachelor of Science in Medical Laboratory Science' },
    { label: 'Bachelor of Science in Nutrition and Dietetics', value: 'Bachelor of Science in Nutrition and Dietetics' },
    { label: '— COM (College of Medicine) —', value: '', isHeader: true },
    { label: 'College of Medicine', value: 'College of Medicine' },
    { label: '— CON (College of Nursing) —', value: '', isHeader: true },
    { label: 'Bachelor of Science in Nursing', value: 'Bachelor of Science in Nursing' },
    { label: '— CST (College of Science and Technology) —', value: '', isHeader: true },
    { label: 'Bachelor of Science in Biology', value: 'Bachelor of Science in Biology' },
    { label: 'Bachelor of Science in Chemistry', value: 'Bachelor of Science in Chemistry' },
    { label: 'Associate in Chemical Technology', value: 'Associate in Chemical Technology' },
    { label: 'Bachelor of Science in Electronics Engineering', value: 'Bachelor of Science in Electronics Engineering' },
    { label: 'Associate in Engineering Technology', value: 'Associate in Engineering Technology' },
    { label: 'Bachelor of Library and Information Science', value: 'Bachelor of Library and Information Science' },
    { label: 'Associate in Library and Information Science', value: 'Associate in Library and Information Science' },
    { label: 'Bachelor of Science in Mathematics', value: 'Bachelor of Science in Mathematics' },
    { label: '— COT (College of Theology) —', value: '', isHeader: true },
    { label: 'Bachelor of Arts in Theology', value: 'Bachelor of Arts in Theology' },
  ];

  // Generate professional resume HTML for PDF
  const generateResumeHTML = () => {
    const skillsHTML = formData.skills.map(skill => 
      `<span class="skill-tag">${skill}</span>`
    ).join('');

    const experienceHTML = formData.experience.map(exp => `
      <div class="experience-item">
        <div class="item-header">
          <div>
            <h3 class="item-title">${exp.title || 'Position'}</h3>
            <p class="item-company">${exp.company || 'Company'}</p>
          </div>
          <span class="item-date">${exp.startDate || 'Start'} — ${exp.endDate || 'Present'}</span>
        </div>
        ${exp.description ? `<p class="item-description">${exp.description}</p>` : ''}
      </div>
    `).join('');

    const educationHTML = formData.education.length > 0 
      ? formData.education.map(edu => `
        <div class="education-item">
          <div class="item-header">
            <div>
              <h3 class="item-title">${edu.degree || 'Degree'}</h3>
              <p class="item-company">${edu.institution || 'Institution'}</p>
              ${edu.major ? `<p class="item-meta">Major: ${edu.major}</p>` : ''}
            </div>
            <span class="item-date">${edu.graduationYear || ''}</span>
          </div>
        </div>
      `).join('')
      : `
        <div class="education-item">
          <div class="item-header">
            <div>
              <h3 class="item-title">${formData.major || 'Major'}</h3>
              <p class="item-company">Adventist University of the Philippines</p>
              ${formData.gpa ? `<p class="item-meta">GPA: ${formData.gpa}</p>` : ''}
            </div>
            <span class="item-date">Expected ${formData.graduationYear || 'Graduation'}</span>
          </div>
        </div>
      `;

    const projectsHTML = formData.projects.map(proj => `
      <div class="project-item">
        <h3 class="item-title">${proj.title || 'Project'}</h3>
        ${proj.technologies?.length > 0 ? `<p class="tech-stack">${proj.technologies.join(' • ')}</p>` : ''}
        ${proj.description ? `<p class="item-description">${proj.description}</p>` : ''}
        ${proj.githubUrl ? `<p class="item-link">🔗 ${proj.githubUrl}</p>` : ''}
      </div>
    `).join('');

    const certificationsHTML = formData.certifications.map(cert => `
      <div class="cert-item">
        <div class="item-header">
          <div>
            <h3 class="item-title">${cert.name || 'Certification'}</h3>
            <p class="item-company">${cert.issuer || 'Issuer'}</p>
          </div>
          <span class="item-date">${cert.issueDate || ''}</span>
        </div>
        ${cert.credentialId ? `<p class="item-meta">Credential ID: ${cert.credentialId}</p>` : ''}
      </div>
    `).join('');

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>${formData.name || 'Resume'}</title>
        <style>
          @import url('https://fonts.googleapis.com/css2?family=Source+Sans+Pro:wght@300;400;600;700&family=Merriweather:wght@400;700&display=swap');
          
          * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
          }
          
          body {
            font-family: 'Source Sans Pro', -apple-system, BlinkMacSystemFont, sans-serif;
            font-size: 11pt;
            line-height: 1.5;
            color: #2d3748;
            background: #ffffff;
            padding: 0;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }
          
          .resume-container {
            max-width: 8.5in;
            margin: 0 auto;
            padding: 0.5in 0.6in;
            background: #ffffff;
          }
          
          /* Header Section */
          .header {
            text-align: center;
            margin-bottom: 24px;
            padding-bottom: 20px;
            border-bottom: 2px solid #0066CC;
          }
          
          .name {
            font-family: 'Merriweather', Georgia, serif;
            font-size: 28pt;
            font-weight: 700;
            color: #1a202c;
            letter-spacing: 1px;
            margin-bottom: 6px;
            text-transform: uppercase;
          }
          
          .title {
            font-size: 13pt;
            color: #0066CC;
            font-weight: 600;
            letter-spacing: 0.5px;
            margin-bottom: 12px;
          }
          
          .contact-info {
            display: flex;
            flex-wrap: wrap;
            justify-content: center;
            gap: 16px;
            font-size: 10pt;
            color: #4a5568;
          }
          
          .contact-item {
            display: flex;
            align-items: center;
            gap: 5px;
          }
          
          .contact-icon {
            color: #0066CC;
          }
          
          .social-links {
            display: flex;
            justify-content: center;
            gap: 20px;
            margin-top: 10px;
            font-size: 10pt;
          }
          
          .social-link {
            color: #0066CC;
            text-decoration: none;
          }
          
          /* Section Styling */
          .section {
            margin-bottom: 20px;
          }
          
          .section-header {
            display: flex;
            align-items: center;
            margin-bottom: 12px;
          }
          
          .section-title {
            font-family: 'Merriweather', Georgia, serif;
            font-size: 12pt;
            font-weight: 700;
            color: #1a202c;
            text-transform: uppercase;
            letter-spacing: 1.5px;
            position: relative;
            padding-bottom: 6px;
          }
          
          .section-title::after {
            content: '';
            position: absolute;
            bottom: 0;
            left: 0;
            width: 100%;
            height: 2px;
            background: linear-gradient(90deg, #0066CC 0%, #FFB800 100%);
          }
          
          .section-line {
            flex: 1;
            height: 1px;
            background: #e2e8f0;
            margin-left: 15px;
          }
          
          /* Summary */
          .summary-text {
            font-size: 10.5pt;
            color: #4a5568;
            line-height: 1.7;
            text-align: justify;
          }
          
          /* Skills */
          .skills-container {
            display: flex;
            flex-wrap: wrap;
            gap: 8px;
          }
          
          .skill-tag {
            background: linear-gradient(135deg, #f0f7ff 0%, #e8f4fd 100%);
            color: #0066CC;
            padding: 5px 14px;
            border-radius: 4px;
            font-size: 9.5pt;
            font-weight: 600;
            border: 1px solid #c3dafe;
          }
          
          /* Experience & Education Items */
          .experience-item, .education-item, .project-item, .cert-item {
            margin-bottom: 16px;
            padding-bottom: 12px;
            border-bottom: 1px dashed #e2e8f0;
          }
          
          .experience-item:last-child, .education-item:last-child, 
          .project-item:last-child, .cert-item:last-child {
            border-bottom: none;
            margin-bottom: 0;
            padding-bottom: 0;
          }
          
          .item-header {
            display: flex;
            justify-content: space-between;
            align-items: flex-start;
            margin-bottom: 6px;
          }
          
          .item-title {
            font-size: 11pt;
            font-weight: 700;
            color: #1a202c;
            margin-bottom: 2px;
          }
          
          .item-company {
            font-size: 10.5pt;
            color: #0066CC;
            font-weight: 600;
          }
          
          .item-date {
            font-size: 9.5pt;
            color: #718096;
            font-weight: 500;
            background: #f7fafc;
            padding: 3px 10px;
            border-radius: 4px;
            white-space: nowrap;
          }
          
          .item-meta {
            font-size: 9.5pt;
            color: #718096;
            font-style: italic;
            margin-top: 2px;
          }
          
          .item-description {
            font-size: 10pt;
            color: #4a5568;
            line-height: 1.6;
            margin-top: 6px;
          }
          
          .item-link {
            font-size: 9pt;
            color: #0066CC;
            margin-top: 4px;
          }
          
          .tech-stack {
            font-size: 9pt;
            color: #FFB800;
            font-weight: 600;
            margin-bottom: 4px;
          }
          
          /* Two Column Layout for Skills and smaller sections */
          .two-column {
            display: flex;
            gap: 30px;
          }
          
          .column {
            flex: 1;
          }
          
          /* Footer */
          .footer {
            margin-top: 24px;
            padding-top: 16px;
            border-top: 1px solid #e2e8f0;
            text-align: center;
            font-size: 8pt;
            color: #a0aec0;
          }
          
          @media print {
            body {
              padding: 0;
            }
            .resume-container {
              padding: 0.4in 0.5in;
            }
          }
        </style>
      </head>
      <body>
        <div class="resume-container">
          <!-- Header -->
          <header class="header">
            <h1 class="name">${formData.name || 'Your Name'}</h1>
            <p class="title">${formData.major || 'Professional Title'}</p>
            <div class="contact-info">
              ${formData.email ? `<span class="contact-item">✉️ ${formData.email}</span>` : ''}
              ${formData.phone ? `<span class="contact-item">📱 ${formData.phone}</span>` : ''}
              ${formData.studentId ? `<span class="contact-item">🎓 ${formData.studentId}</span>` : ''}
            </div>
            <div class="social-links">
              ${formData.linkedin ? `<span class="social-link">🔗 LinkedIn</span>` : ''}
              ${formData.github ? `<span class="social-link">💻 GitHub</span>` : ''}
              ${formData.portfolio ? `<span class="social-link">🌐 Portfolio</span>` : ''}
            </div>
          </header>

          <!-- Professional Summary -->
          ${formData.bio ? `
          <section class="section">
            <div class="section-header">
              <h2 class="section-title">Professional Summary</h2>
              <div class="section-line"></div>
            </div>
            <p class="summary-text">${formData.bio}</p>
          </section>
          ` : ''}

          <!-- Skills -->
          ${formData.skills.length > 0 ? `
          <section class="section">
            <div class="section-header">
              <h2 class="section-title">Technical Skills</h2>
              <div class="section-line"></div>
            </div>
            <div class="skills-container">
              ${skillsHTML}
            </div>
          </section>
          ` : ''}

          <!-- Experience -->
          ${formData.experience.length > 0 ? `
          <section class="section">
            <div class="section-header">
              <h2 class="section-title">Work Experience</h2>
              <div class="section-line"></div>
            </div>
            ${experienceHTML}
          </section>
          ` : ''}

          <!-- Education -->
          <section class="section">
            <div class="section-header">
              <h2 class="section-title">Education</h2>
              <div class="section-line"></div>
            </div>
            ${educationHTML}
          </section>

          <!-- Projects -->
          ${formData.projects.length > 0 ? `
          <section class="section">
            <div class="section-header">
              <h2 class="section-title">Projects</h2>
              <div class="section-line"></div>
            </div>
            ${projectsHTML}
          </section>
          ` : ''}

          <!-- Certifications -->
          ${formData.certifications.length > 0 ? `
          <section class="section">
            <div class="section-header">
              <h2 class="section-title">Certifications & Training</h2>
              <div class="section-line"></div>
            </div>
            ${certificationsHTML}
          </section>
          ` : ''}

          <footer class="footer">
            Generated with ScholarConnect Resume Builder
          </footer>
        </div>
      </body>
      </html>
    `;
  };

  // Download resume as PDF
  const handleDownloadResume = async () => {
    try {
      setGeneratingPdf(true);
      const html = generateResumeHTML();
      
      const { uri } = await Print.printToFileAsync({
        html,
        base64: false,
      });

      if (Platform.OS === 'web') {
        // For web, create a download link
        const link = document.createElement('a');
        link.href = uri;
        link.download = `${formData.name || 'Resume'}_Resume.pdf`;
        link.click();
      } else {
        // For mobile, use sharing
        const canShare = await Sharing.isAvailableAsync();
        if (canShare) {
          await Sharing.shareAsync(uri, {
            mimeType: 'application/pdf',
            dialogTitle: 'Download Resume',
            UTI: 'com.adobe.pdf',
          });
        } else {
          Alert.alert('Success', `Resume saved to: ${uri}`);
        }
      }
    } catch (error) {
      console.error('Error generating PDF:', error);
      Alert.alert('Error', 'Failed to generate PDF. Please try again.');
    } finally {
      setGeneratingPdf(false);
    }
  };

  // Print resume directly
  const handlePrintResume = async () => {
    try {
      setGeneratingPdf(true);
      const html = generateResumeHTML();
      await Print.printAsync({ html });
    } catch (error) {
      console.error('Error printing:', error);
      Alert.alert('Error', 'Failed to print resume.');
    } finally {
      setGeneratingPdf(false);
    }
  };

  useEffect(() => {
    loadUserProfile();
  }, [user, userProfile]);

  const loadUserProfile = async () => {
    try {
      setLoading(true);
      
      // Load both profile and scholarship application data in parallel
      const [profile, scholarshipResponse] = await Promise.all([
        databaseService.getStudentProfile(user?.email),
        scholarshipService.getMyApplication().catch(() => ({ application: null }))
      ]);
      
      const scholarshipApp = scholarshipResponse?.application;
      setScholarshipApplication(scholarshipApp);
      
      // Get course/major from scholarship application based on applicant type
      const courseFromApp = scholarshipApp?.applicant_type === 'new' 
        ? scholarshipApp?.course_to_take 
        : scholarshipApp?.course_of_study;
      
      if (profile) {
        setFormData({
          name: profile.name || scholarshipApp?.full_name || userProfile?.fullName || user?.name || "",
          email: profile.email || scholarshipApp?.email || user?.email || "",
          phone: profile.phone || scholarshipApp?.contact_number || userProfile?.phoneNumber || "",
          studentId: profile.studentId || userProfile?.studentId || "",
          major: profile.major || courseFromApp || userProfile?.major || "",
          graduationYear: profile.graduationYear || "",
          gpa: profile.gpa || scholarshipApp?.cumulative_gpa || userProfile?.gpa?.toString() || "",
          bio: profile.bio || "",
          skills: Array.isArray(profile.skills) ? profile.skills : (scholarshipApp?.skills ? scholarshipApp.skills.split(',').map(s => s.trim()).filter(s => s) : []),
          experience: Array.isArray(profile.experience) ? profile.experience : [],
          education: Array.isArray(profile.education) ? profile.education : [],
          projects: Array.isArray(profile.projects) ? profile.projects : [],
          certifications: Array.isArray(profile.certifications) ? profile.certifications : [],
          linkedin: profile.linkedin || "",
          github: profile.github || "",
          portfolio: profile.portfolio || "",
          // Scholarship application fields
          birthday: profile.birthday || scholarshipApp?.birthday || "",
          gender: profile.gender || scholarshipApp?.gender || "",
          permanentAddress: profile.permanentAddress || scholarshipApp?.permanent_address || "",
          religion: profile.religion || scholarshipApp?.religion || "",
          isBaptized: profile.isBaptized || scholarshipApp?.is_baptized || "",
          numberOfUnits: profile.numberOfUnits || scholarshipApp?.number_of_units || "",
          yearLevel: profile.yearLevel || scholarshipApp?.year_level || "",
        });
        if (profile.profileImage) setImage(profile.profileImage);
        
        // Check if religion is not in the standard list (custom "Others" value)
        if (scholarshipApp?.religion && !religionOptions.includes(scholarshipApp.religion) && scholarshipApp.religion !== 'Others') {
          setOtherReligion(scholarshipApp.religion);
          setFormData(prev => ({ ...prev, religion: 'Others' }));
        }
      } else {
        setFormData(prev => ({
          ...prev,
          name: scholarshipApp?.full_name || userProfile?.fullName || user?.name || "",
          email: scholarshipApp?.email || user?.email || "",
          phone: scholarshipApp?.contact_number || userProfile?.phoneNumber || "",
          studentId: userProfile?.studentId || "",
          major: courseFromApp || userProfile?.major || "",
          gpa: scholarshipApp?.cumulative_gpa || userProfile?.gpa?.toString() || "",
          birthday: scholarshipApp?.birthday || "",
          gender: scholarshipApp?.gender || "",
          permanentAddress: scholarshipApp?.permanent_address || "",
          religion: scholarshipApp?.religion || "",
          isBaptized: scholarshipApp?.is_baptized || "",
          numberOfUnits: scholarshipApp?.number_of_units || "",
          yearLevel: scholarshipApp?.year_level || "",
          skills: scholarshipApp?.skills ? scholarshipApp.skills.split(',').map(s => s.trim()).filter(s => s) : [],
        }));
        
        // Check if religion is not in the standard list (custom "Others" value)
        if (scholarshipApp?.religion && !religionOptions.includes(scholarshipApp.religion) && scholarshipApp.religion !== 'Others') {
          setOtherReligion(scholarshipApp.religion);
          setFormData(prev => ({ ...prev, religion: 'Others' }));
        }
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

  const [skillInput, setSkillInput] = useState("");
  
  const handleSkillsChange = (text) => {
    // Check if user pressed space or comma to add a skill
    if (text.endsWith(' ') || text.endsWith(',')) {
      const newSkill = text.slice(0, -1).trim();
      if (newSkill && !formData.skills.includes(newSkill)) {
        setFormData((prev) => ({ ...prev, skills: [...prev.skills, newSkill] }));
      }
      setSkillInput("");
    } else {
      setSkillInput(text);
    }
  };
  
  const handleRemoveSkill = (skillToRemove) => {
    setFormData((prev) => ({
      ...prev,
      skills: prev.skills.filter(skill => skill !== skillToRemove)
    }));
  };
  
  const handleSkillsKeyPress = (e) => {
    // For web: handle Enter key to add skill
    if (e.nativeEvent.key === 'Enter' && skillInput.trim()) {
      const newSkill = skillInput.trim();
      if (!formData.skills.includes(newSkill)) {
        setFormData((prev) => ({ ...prev, skills: [...prev.skills, newSkill] }));
      }
      setSkillInput("");
      e.preventDefault();
    }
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
      
      // Prepare the final religion value
      const finalReligion = formData.religion === 'Others' ? otherReligion : formData.religion;
      
      const profileData = {
        ...formData,
        religion: finalReligion,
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
      
      // Save to profile
      await databaseService.updateStudentProfile(profileData);
      
      // Also update scholarship application if exists
      if (scholarshipApplication) {
        const scholarshipUpdateData = {
          fullName: formData.name,
          birthday: formData.birthday,
          gender: formData.gender,
          contactNumber: formData.phone,
          permanentAddress: formData.permanentAddress,
          religion: finalReligion,
          isBaptized: formData.isBaptized,
          numberOfUnits: formData.numberOfUnits,
          skills: formData.skills.join(', '),
        };
        
        // Add course based on applicant type
        if (scholarshipApplication.applicant_type === 'new') {
          scholarshipUpdateData.courseToTake = formData.major;
        } else {
          scholarshipUpdateData.courseOfStudy = formData.major;
          scholarshipUpdateData.yearLevel = formData.yearLevel;
          scholarshipUpdateData.cumulativeGpa = formData.gpa;
        }
        
        try {
          await scholarshipService.updateMyApplication(scholarshipUpdateData);
        } catch (scholarshipError) {
          console.log("Note: Scholarship update skipped or failed:", scholarshipError.message);
        }
      }
      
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
              <Text style={styles.inputLabel}>Course/Major</Text>
              <TouchableOpacity
                style={styles.dropdownButton}
                onPress={() => setShowCourseModal(true)}
              >
                <Text style={[styles.dropdownText, !formData.major && { color: '#999' }]} numberOfLines={1}>
                  {formData.major || 'Select your course'}
                </Text>
                <Ionicons name="chevron-down" size={20} color={colors.textSecondary} />
              </TouchableOpacity>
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

        {/* Personal Details (from Scholarship Application) */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <LinearGradient colors={[colors.primary, colors.primaryLight]} style={styles.sectionIcon}>
              <Ionicons name="id-card-outline" size={18} color="#fff" />
            </LinearGradient>
            <Text style={styles.sectionTitle}>Personal Details</Text>
          </View>
          
          <View style={styles.rowInputs}>
            <View style={[styles.inputGroup, { flex: 1, marginRight: 10 }]}>
              <Text style={styles.inputLabel}>Birthday</Text>
              <TextInput
                style={styles.input}
                placeholder="MM/DD/YYYY"
                placeholderTextColor="#999"
                value={formData.birthday}
                onChangeText={(value) => handleInputChange("birthday", value)}
              />
            </View>
            <View style={[styles.inputGroup, { flex: 1 }]}>
              <Text style={styles.inputLabel}>Gender</Text>
              <View style={styles.radioGroupRow}>
                {['Male', 'Female'].map((option) => (
                  <TouchableOpacity
                    key={option}
                    style={styles.radioOption}
                    onPress={() => handleInputChange('gender', option)}
                  >
                    <View style={[styles.radio, formData.gender === option && styles.radioSelected]}>
                      {formData.gender === option && <View style={styles.radioInner} />}
                    </View>
                    <Text style={styles.radioText}>{option}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          </View>
          
          <View style={styles.rowInputs}>
            <View style={[styles.inputGroup, { flex: 1, marginRight: 10 }]}>
              <Text style={styles.inputLabel}>Religion</Text>
              <TouchableOpacity
                style={styles.dropdownButton}
                onPress={() => setShowReligionModal(true)}
              >
                <Text style={[styles.dropdownText, !formData.religion && { color: '#999' }]}>
                  {formData.religion || 'Select religion'}
                </Text>
                <Ionicons name="chevron-down" size={20} color={colors.textSecondary} />
              </TouchableOpacity>
              {formData.religion === 'Others' && (
                <TextInput
                  style={[styles.input, { marginTop: 8 }]}
                  placeholder="Please specify your religion"
                  placeholderTextColor="#999"
                  value={otherReligion}
                  onChangeText={setOtherReligion}
                />
              )}
            </View>
            <View style={[styles.inputGroup, { flex: 1 }]}>
              <Text style={styles.inputLabel}>If SDA, are you baptized?</Text>
              <View style={styles.radioGroupRow}>
                {['Yes', 'No'].map((option) => (
                  <TouchableOpacity
                    key={option}
                    style={styles.radioOption}
                    onPress={() => handleInputChange('isBaptized', option)}
                  >
                    <View style={[styles.radio, formData.isBaptized === option && styles.radioSelected]}>
                      {formData.isBaptized === option && <View style={styles.radioInner} />}
                    </View>
                    <Text style={styles.radioText}>{option}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          </View>
          
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Permanent Address / Current Address</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder="Enter your complete address"
              placeholderTextColor="#999"
              value={formData.permanentAddress}
              onChangeText={(value) => handleInputChange("permanentAddress", value)}
              multiline
              numberOfLines={3}
            />
          </View>
          
          {scholarshipApplication?.applicant_type === 'returning' && (
            <View style={styles.rowInputs}>
              <View style={[styles.inputGroup, { flex: 1, marginRight: 10 }]}>
                <Text style={styles.inputLabel}>Year Level</Text>
                <TextInput
                  style={styles.input}
                  placeholder="e.g., 2nd Year"
                  placeholderTextColor="#999"
                  value={formData.yearLevel}
                  onChangeText={(value) => handleInputChange("yearLevel", value)}
                />
              </View>
              <View style={[styles.inputGroup, { flex: 1 }]}>
                <Text style={styles.inputLabel}>Number of Units</Text>
                <TextInput
                  style={styles.input}
                  placeholder="e.g., 21"
                  placeholderTextColor="#999"
                  value={formData.numberOfUnits}
                  onChangeText={(value) => handleInputChange("numberOfUnits", value)}
                  keyboardType="numeric"
                />
              </View>
            </View>
          )}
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
            <Text style={styles.skillsHint}>Type a skill and press Space or Comma to add it</Text>
            <TextInput
              style={[styles.input, styles.skillInput]}
              placeholder="Type a skill and press space or comma..."
              placeholderTextColor="#999"
              value={skillInput}
              onChangeText={handleSkillsChange}
              onKeyPress={handleSkillsKeyPress}
            />
          </View>
          {formData.skills.length > 0 && (
            <View style={styles.skillsContainer}>
              {formData.skills.map((skill, index) => (
                <TouchableOpacity
                  key={index}
                  onPress={() => handleRemoveSkill(skill)}
                  activeOpacity={0.7}
                >
                  <LinearGradient
                    colors={[colors.primary, colors.primaryLight]}
                    style={styles.skillTag}
                  >
                    <Text style={styles.skillText}>{skill}</Text>
                    <Ionicons name="close" size={14} color="#fff" style={styles.skillRemoveIcon} />
                  </LinearGradient>
                </TouchableOpacity>
              ))}
            </View>
          )}
          {formData.skills.length === 0 && (
            <Text style={styles.noSkillsText}>No skills added yet</Text>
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

      {/* Religion Selection Modal */}
      <Modal
        visible={showReligionModal}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowReligionModal(false)}
      >
        <TouchableOpacity 
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setShowReligionModal(false)}
        >
          <View style={styles.dropdownModalContent}>
            <View style={styles.dropdownModalHeader}>
              <Text style={styles.dropdownModalTitle}>Select Religion</Text>
              <TouchableOpacity onPress={() => setShowReligionModal(false)}>
                <Ionicons name="close" size={24} color={colors.text} />
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.dropdownModalScroll}>
              {religionOptions.map((religion) => (
                <TouchableOpacity
                  key={religion}
                  style={[
                    styles.dropdownModalOption,
                    formData.religion === religion && styles.dropdownModalOptionSelected
                  ]}
                  onPress={() => {
                    handleInputChange('religion', religion);
                    if (religion !== 'Others') {
                      setOtherReligion('');
                    }
                    setShowReligionModal(false);
                  }}
                >
                  <Text style={[
                    styles.dropdownModalOptionText,
                    formData.religion === religion && styles.dropdownModalOptionTextSelected
                  ]}>
                    {religion}
                  </Text>
                  {formData.religion === religion && (
                    <Ionicons name="checkmark" size={20} color={colors.primary} />
                  )}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Course Selection Modal */}
      <Modal
        visible={showCourseModal}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowCourseModal(false)}
      >
        <TouchableOpacity 
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setShowCourseModal(false)}
        >
          <View style={[styles.dropdownModalContent, { maxHeight: '80%' }]}>
            <View style={styles.dropdownModalHeader}>
              <Text style={styles.dropdownModalTitle}>Select Course</Text>
              <TouchableOpacity onPress={() => setShowCourseModal(false)}>
                <Ionicons name="close" size={24} color={colors.text} />
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.dropdownModalScroll}>
              {courseOptions.map((course, index) => (
                course.isHeader ? (
                  <View key={index} style={styles.courseHeaderItem}>
                    <Text style={styles.courseHeaderItemText}>{course.label}</Text>
                  </View>
                ) : (
                  <TouchableOpacity
                    key={index}
                    style={[
                      styles.dropdownModalOption,
                      formData.major === course.value && styles.dropdownModalOptionSelected
                    ]}
                    onPress={() => {
                      handleInputChange('major', course.value);
                      setShowCourseModal(false);
                    }}
                  >
                    <Text style={[
                      styles.dropdownModalOptionText,
                      formData.major === course.value && styles.dropdownModalOptionTextSelected
                    ]}>
                      {course.label}
                    </Text>
                    {formData.major === course.value && (
                      <Ionicons name="checkmark" size={20} color={colors.primary} />
                    )}
                  </TouchableOpacity>
                )
              ))}
            </ScrollView>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Professional Resume Preview Modal */}
      <Modal
        visible={showResumePreview}
        animationType="slide"
        onRequestClose={() => setShowResumePreview(false)}
      >
        <View style={styles.resumeModalContainer}>
          {/* Professional Header */}
          <View style={styles.resumeModalHeader}>
            <LinearGradient
              colors={['#1a365d', '#2c5282']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.resumeHeaderGradient}
            >
              <View style={styles.resumeModalNav}>
                <TouchableOpacity 
                  onPress={() => setShowResumePreview(false)} 
                  style={styles.resumeModalClose}
                >
                  <Ionicons name="close" size={24} color="#fff" />
                </TouchableOpacity>
                <Text style={styles.resumeModalTitle}>Professional Resume</Text>
                <View style={{ width: 40 }} />
              </View>
              
              {/* Action Buttons */}
              <View style={styles.resumeActionButtons}>
                <TouchableOpacity 
                  style={styles.resumeActionBtn}
                  onPress={handleDownloadResume}
                  disabled={generatingPdf}
                >
                  {generatingPdf ? (
                    <ActivityIndicator size="small" color="#1a365d" />
                  ) : (
                    <Ionicons name="download-outline" size={20} color="#1a365d" />
                  )}
                  <Text style={styles.resumeActionText}>Download PDF</Text>
                </TouchableOpacity>
                
                <TouchableOpacity 
                  style={[styles.resumeActionBtn, styles.resumeActionBtnSecondary]}
                  onPress={handlePrintResume}
                  disabled={generatingPdf}
                >
                  <Ionicons name="print-outline" size={20} color="#fff" />
                  <Text style={[styles.resumeActionText, { color: '#fff' }]}>Print</Text>
                </TouchableOpacity>
              </View>
            </LinearGradient>
          </View>
          
          <ScrollView style={styles.resumeContent} showsVerticalScrollIndicator={false}>
            {/* Professional Resume Paper */}
            <View style={styles.resumePaper}>
              {/* Header Section */}
              <View style={styles.proResumeHeader}>
                <Text style={styles.proResumeName}>{formData.name || 'YOUR NAME'}</Text>
                <Text style={styles.proResumeTitle}>{formData.major || 'Professional Title'}</Text>
                
                <View style={styles.proContactDivider} />
                
                <View style={styles.proContactRow}>
                  {formData.email && (
                    <View style={styles.proContactItem}>
                      <Ionicons name="mail" size={14} color="#0066CC" />
                      <Text style={styles.proContactText}>{formData.email}</Text>
                    </View>
                  )}
                  {formData.phone && (
                    <View style={styles.proContactItem}>
                      <Ionicons name="call" size={14} color="#0066CC" />
                      <Text style={styles.proContactText}>{formData.phone}</Text>
                    </View>
                  )}
                  {formData.studentId && (
                    <View style={styles.proContactItem}>
                      <Ionicons name="school" size={14} color="#0066CC" />
                      <Text style={styles.proContactText}>{formData.studentId}</Text>
                    </View>
                  )}
                </View>
                
                {(formData.linkedin || formData.github || formData.portfolio) && (
                  <View style={styles.proSocialRow}>
                    {formData.linkedin && (
                      <View style={styles.proSocialItem}>
                        <Ionicons name="logo-linkedin" size={16} color="#0077B5" />
                        <Text style={styles.proSocialText}>LinkedIn</Text>
                      </View>
                    )}
                    {formData.github && (
                      <View style={styles.proSocialItem}>
                        <Ionicons name="logo-github" size={16} color="#333" />
                        <Text style={styles.proSocialText}>GitHub</Text>
                      </View>
                    )}
                    {formData.portfolio && (
                      <View style={styles.proSocialItem}>
                        <Ionicons name="globe" size={16} color="#0066CC" />
                        <Text style={styles.proSocialText}>Portfolio</Text>
                      </View>
                    )}
                  </View>
                )}
              </View>

              {/* Professional Summary */}
              {formData.bio && (
                <View style={styles.proSection}>
                  <View style={styles.proSectionHeader}>
                    <Text style={styles.proSectionTitle}>PROFESSIONAL SUMMARY</Text>
                    <View style={styles.proSectionLine} />
                  </View>
                  <Text style={styles.proSummaryText}>{formData.bio}</Text>
                </View>
              )}

              {/* Skills Section */}
              {formData.skills.length > 0 && (
                <View style={styles.proSection}>
                  <View style={styles.proSectionHeader}>
                    <Text style={styles.proSectionTitle}>TECHNICAL SKILLS</Text>
                    <View style={styles.proSectionLine} />
                  </View>
                  <View style={styles.proSkillsGrid}>
                    {formData.skills.map((skill, index) => (
                      <View key={index} style={styles.proSkillTag}>
                        <Text style={styles.proSkillText}>{skill}</Text>
                      </View>
                    ))}
                  </View>
                </View>
              )}

              {/* Experience Section */}
              {formData.experience.length > 0 && (
                <View style={styles.proSection}>
                  <View style={styles.proSectionHeader}>
                    <Text style={styles.proSectionTitle}>WORK EXPERIENCE</Text>
                    <View style={styles.proSectionLine} />
                  </View>
                  {formData.experience.map((exp, index) => (
                    <View key={exp.id || index} style={styles.proExperienceItem}>
                      <View style={styles.proExpHeader}>
                        <View style={styles.proExpMain}>
                          <Text style={styles.proExpTitle}>{exp.title || 'Position'}</Text>
                          <Text style={styles.proExpCompany}>{exp.company || 'Company'}</Text>
                        </View>
                        <View style={styles.proExpDateBadge}>
                          <Text style={styles.proExpDate}>
                            {exp.startDate || 'Start'} — {exp.endDate || 'Present'}
                          </Text>
                        </View>
                      </View>
                      {exp.description && (
                        <Text style={styles.proExpDescription}>{exp.description}</Text>
                      )}
                    </View>
                  ))}
                </View>
              )}

              {/* Education Section */}
              <View style={styles.proSection}>
                <View style={styles.proSectionHeader}>
                  <Text style={styles.proSectionTitle}>EDUCATION</Text>
                  <View style={styles.proSectionLine} />
                </View>
                {formData.education.length > 0 ? (
                  formData.education.map((edu, index) => (
                    <View key={edu.id || index} style={styles.proEducationItem}>
                      <View style={styles.proExpHeader}>
                        <View style={styles.proExpMain}>
                          <Text style={styles.proExpTitle}>{edu.degree || 'Degree'}</Text>
                          <Text style={styles.proExpCompany}>{edu.institution || 'Institution'}</Text>
                          {edu.major && <Text style={styles.proExpMeta}>Major: {edu.major}</Text>}
                        </View>
                        <View style={styles.proExpDateBadge}>
                          <Text style={styles.proExpDate}>{edu.graduationYear || ''}</Text>
                        </View>
                      </View>
                    </View>
                  ))
                ) : (
                  <View style={styles.proEducationItem}>
                    <View style={styles.proExpHeader}>
                      <View style={styles.proExpMain}>
                        <Text style={styles.proExpTitle}>{formData.major || 'Your Major'}</Text>
                        <Text style={styles.proExpCompany}>Adventist University of the Philippines</Text>
                        {formData.gpa && <Text style={styles.proExpMeta}>GPA: {formData.gpa}</Text>}
                      </View>
                      <View style={styles.proExpDateBadge}>
                        <Text style={styles.proExpDate}>Expected {formData.graduationYear || 'Graduation'}</Text>
                      </View>
                    </View>
                  </View>
                )}
              </View>

              {/* Projects Section */}
              {formData.projects.length > 0 && (
                <View style={styles.proSection}>
                  <View style={styles.proSectionHeader}>
                    <Text style={styles.proSectionTitle}>PROJECTS</Text>
                    <View style={styles.proSectionLine} />
                  </View>
                  {formData.projects.map((proj, index) => (
                    <View key={proj.id || index} style={styles.proProjectItem}>
                      <Text style={styles.proExpTitle}>{proj.title || 'Project'}</Text>
                      {proj.technologies && proj.technologies.length > 0 && (
                        <Text style={styles.proTechStack}>
                          {proj.technologies.join(' • ')}
                        </Text>
                      )}
                      {proj.description && (
                        <Text style={styles.proExpDescription}>{proj.description}</Text>
                      )}
                      {proj.githubUrl && (
                        <View style={styles.proLinkRow}>
                          <Ionicons name="link" size={12} color="#0066CC" />
                          <Text style={styles.proLinkText}>{proj.githubUrl}</Text>
                        </View>
                      )}
                    </View>
                  ))}
                </View>
              )}

              {/* Certifications Section */}
              {formData.certifications.length > 0 && (
                <View style={styles.proSection}>
                  <View style={styles.proSectionHeader}>
                    <Text style={styles.proSectionTitle}>CERTIFICATIONS & TRAINING</Text>
                    <View style={styles.proSectionLine} />
                  </View>
                  {formData.certifications.map((cert, index) => (
                    <View key={cert.id || index} style={styles.proCertItem}>
                      <View style={styles.proExpHeader}>
                        <View style={styles.proExpMain}>
                          <Text style={styles.proExpTitle}>{cert.name || 'Certification'}</Text>
                          <Text style={styles.proExpCompany}>{cert.issuer || 'Issuer'}</Text>
                          {cert.credentialId && (
                            <Text style={styles.proExpMeta}>Credential ID: {cert.credentialId}</Text>
                          )}
                        </View>
                        <View style={styles.proExpDateBadge}>
                          <Text style={styles.proExpDate}>{cert.issueDate || ''}</Text>
                        </View>
                      </View>
                    </View>
                  ))}
                </View>
              )}

              {/* Footer */}
              <View style={styles.proFooter}>
                <View style={styles.proFooterLine} />
                <Text style={styles.proFooterText}>
                  Generated with ScholarConnect Resume Builder
                </Text>
              </View>
            </View>
            
            <View style={{ height: 30 }} />
          </ScrollView>
          
          <View style={styles.resumeModalFooter}>
            <TouchableOpacity 
              style={styles.downloadPdfButton}
              onPress={handleDownloadResume}
              disabled={generatingPdf}
            >
              <LinearGradient
                colors={generatingPdf ? ['#999', '#888'] : ['#0066CC', '#3399FF']}
                style={styles.downloadPdfGradient}
              >
                {generatingPdf ? (
                  <>
                    <ActivityIndicator size="small" color="#fff" />
                    <Text style={styles.downloadPdfText}>Generating...</Text>
                  </>
                ) : (
                  <>
                    <Ionicons name="download" size={22} color="#fff" />
                    <Text style={styles.downloadPdfText}>Download Resume as PDF</Text>
                  </>
                )}
              </LinearGradient>
            </TouchableOpacity>
            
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
    marginTop: 12,
    gap: 8,
  },
  skillTag: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
  },
  skillText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '600',
  },
  skillRemoveIcon: {
    marginLeft: 6,
  },
  skillInput: {
    height: 50,
    textAlignVertical: 'center',
  },
  skillsHint: {
    fontSize: 12,
    color: colors.textMuted,
    marginBottom: 8,
    fontStyle: 'italic',
  },
  noSkillsText: {
    fontSize: 13,
    color: colors.textMuted,
    marginTop: 8,
    fontStyle: 'italic',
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
  // Professional Resume Modal Styles
  resumeModalContainer: {
    flex: 1,
    backgroundColor: '#f1f5f9',
  },
  resumeModalHeader: {
    backgroundColor: '#1a365d',
  },
  resumeHeaderGradient: {
    paddingTop: Platform.OS === 'ios' ? 50 : 30,
    paddingBottom: 20,
    paddingHorizontal: 16,
  },
  resumeModalNav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  resumeModalClose: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.15)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  resumeModalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#fff',
    letterSpacing: 0.5,
  },
  resumeActionButtons: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 12,
  },
  resumeActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#fff',
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 25,
  },
  resumeActionBtnSecondary: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
  },
  resumeActionText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1a365d',
  },
  resumeContent: {
    flex: 1,
    padding: 16,
  },
  // Professional Resume Paper
  resumePaper: {
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 28,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 5,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  proResumeHeader: {
    alignItems: 'center',
    paddingBottom: 20,
    marginBottom: 20,
    borderBottomWidth: 2,
    borderBottomColor: '#0066CC',
  },
  proResumeName: {
    fontSize: 28,
    fontWeight: '700',
    color: '#1a202c',
    letterSpacing: 2,
    textTransform: 'uppercase',
    marginBottom: 6,
    textAlign: 'center',
  },
  proResumeTitle: {
    fontSize: 15,
    color: '#0066CC',
    fontWeight: '600',
    letterSpacing: 0.5,
    marginBottom: 16,
  },
  proContactDivider: {
    width: 50,
    height: 3,
    backgroundColor: '#FFB800',
    marginBottom: 16,
    borderRadius: 2,
  },
  proContactRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 20,
    marginBottom: 10,
  },
  proContactItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  proContactText: {
    fontSize: 12,
    color: '#4a5568',
  },
  proSocialRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 20,
    marginTop: 6,
  },
  proSocialItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  proSocialText: {
    fontSize: 11,
    color: '#0066CC',
    fontWeight: '500',
  },
  // Professional Sections
  proSection: {
    marginBottom: 20,
  },
  proSectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
  },
  proSectionTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1a202c',
    letterSpacing: 1.5,
    paddingBottom: 6,
    borderBottomWidth: 2,
    borderBottomColor: '#0066CC',
  },
  proSectionLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#e2e8f0',
    marginLeft: 16,
  },
  proSummaryText: {
    fontSize: 13,
    color: '#4a5568',
    lineHeight: 22,
    textAlign: 'justify',
  },
  // Skills Grid
  proSkillsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  proSkillTag: {
    backgroundColor: '#f0f7ff',
    paddingVertical: 6,
    paddingHorizontal: 14,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: '#c3dafe',
  },
  proSkillText: {
    fontSize: 12,
    color: '#0066CC',
    fontWeight: '600',
  },
  // Experience Items
  proExperienceItem: {
    marginBottom: 16,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f4f8',
    borderStyle: 'dashed',
  },
  proEducationItem: {
    marginBottom: 14,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f4f8',
    borderStyle: 'dashed',
  },
  proProjectItem: {
    marginBottom: 16,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f4f8',
    borderStyle: 'dashed',
  },
  proCertItem: {
    marginBottom: 14,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f4f8',
    borderStyle: 'dashed',
  },
  proExpHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 6,
  },
  proExpMain: {
    flex: 1,
    marginRight: 12,
  },
  proExpTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1a202c',
    marginBottom: 2,
  },
  proExpCompany: {
    fontSize: 13,
    color: '#0066CC',
    fontWeight: '600',
    marginBottom: 2,
  },
  proExpMeta: {
    fontSize: 11,
    color: '#718096',
    fontStyle: 'italic',
    marginTop: 2,
  },
  proExpDateBadge: {
    backgroundColor: '#f7fafc',
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 4,
  },
  proExpDate: {
    fontSize: 11,
    color: '#718096',
    fontWeight: '500',
  },
  proExpDescription: {
    fontSize: 12,
    color: '#4a5568',
    lineHeight: 20,
    marginTop: 6,
  },
  proTechStack: {
    fontSize: 11,
    color: '#FFB800',
    fontWeight: '600',
    marginBottom: 4,
  },
  proLinkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 6,
  },
  proLinkText: {
    fontSize: 11,
    color: '#0066CC',
  },
  // Footer
  proFooter: {
    marginTop: 24,
    paddingTop: 16,
    alignItems: 'center',
  },
  proFooterLine: {
    width: '100%',
    height: 1,
    backgroundColor: '#e2e8f0',
    marginBottom: 12,
  },
  proFooterText: {
    fontSize: 9,
    color: '#a0aec0',
    letterSpacing: 0.5,
  },
  // Modal Footer
  resumeModalFooter: {
    padding: 16,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
    gap: 10,
  },
  downloadPdfButton: {
    borderRadius: 12,
    overflow: 'hidden',
  },
  downloadPdfGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    gap: 10,
  },
  downloadPdfText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  resumeCloseButton: {
    backgroundColor: '#f7fafc',
    padding: 14,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  resumeCloseButtonText: {
    color: '#4a5568',
    fontSize: 15,
    fontWeight: '600',
  },
  // Dropdown and Modal Styles
  dropdownButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: 12,
    padding: 14,
    backgroundColor: colors.backgroundLight,
  },
  dropdownText: {
    fontSize: 15,
    color: colors.text,
    flex: 1,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  dropdownModalContent: {
    backgroundColor: colors.background,
    borderRadius: 16,
    width: '100%',
    maxWidth: 500,
    maxHeight: '70%',
    overflow: 'hidden',
  },
  dropdownModalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.backgroundLight,
  },
  dropdownModalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: colors.text,
  },
  dropdownModalScroll: {
    maxHeight: 400,
  },
  dropdownModalOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  dropdownModalOptionSelected: {
    backgroundColor: colors.backgroundLight,
  },
  dropdownModalOptionText: {
    fontSize: 15,
    color: colors.text,
    flex: 1,
  },
  dropdownModalOptionTextSelected: {
    color: colors.primary,
    fontWeight: '600',
  },
  courseHeaderItem: {
    backgroundColor: colors.primary + '15',
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  courseHeaderItemText: {
    fontSize: 13,
    fontWeight: 'bold',
    color: colors.primary,
  },
  // Radio button styles
  radioGroupRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    paddingTop: 8,
  },
  radioOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  radio: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: colors.border,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.background,
  },
  radioSelected: {
    borderColor: colors.primary,
  },
  radioInner: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: colors.primary,
  },
  radioText: {
    fontSize: 14,
    color: colors.text,
  },
});

