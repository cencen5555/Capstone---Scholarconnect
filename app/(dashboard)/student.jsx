import React, { useState, useEffect, useRef } from "react";
import { View, Text, TextInput, TouchableOpacity, ScrollView, StyleSheet, Alert, Platform, Dimensions, Modal, useWindowDimensions, Animated } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { useUser } from "../../hooks/useUser";
import { databaseService, applicationService, contractService, chatbotService } from "../../lib/api";
import { Ionicons } from "@expo/vector-icons";

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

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
    warning: '#FFB800',
};

// Animated Typing Indicator Component
const TypingIndicator = () => {
  const dot1 = useRef(new Animated.Value(0)).current;
  const dot2 = useRef(new Animated.Value(0)).current;
  const dot3 = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const animateDots = () => {
      Animated.loop(
        Animated.stagger(150, [
          Animated.sequence([
            Animated.timing(dot1, { toValue: 1, duration: 300, useNativeDriver: true }),
            Animated.timing(dot1, { toValue: 0, duration: 300, useNativeDriver: true }),
          ]),
          Animated.sequence([
            Animated.timing(dot2, { toValue: 1, duration: 300, useNativeDriver: true }),
            Animated.timing(dot2, { toValue: 0, duration: 300, useNativeDriver: true }),
          ]),
          Animated.sequence([
            Animated.timing(dot3, { toValue: 1, duration: 300, useNativeDriver: true }),
            Animated.timing(dot3, { toValue: 0, duration: 300, useNativeDriver: true }),
          ]),
        ])
      ).start();
    };
    animateDots();
  }, []);

  const dotStyle = (animValue) => ({
    opacity: animValue.interpolate({ inputRange: [0, 1], outputRange: [0.3, 1] }),
    transform: [{ scale: animValue.interpolate({ inputRange: [0, 1], outputRange: [1, 1.2] }) }],
  });

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 4 }}>
      <Animated.View style={[{ width: 8, height: 8, borderRadius: 4, backgroundColor: colors.primary }, dotStyle(dot1)]} />
      <Animated.View style={[{ width: 8, height: 8, borderRadius: 4, backgroundColor: colors.primary }, dotStyle(dot2)]} />
      <Animated.View style={[{ width: 8, height: 8, borderRadius: 4, backgroundColor: colors.primary }, dotStyle(dot3)]} />
    </View>
  );
};

export default function StudentDashboard() {
  const { logout, user, userProfile } = useUser();
  const router = useRouter();
  const windowDimensions = useWindowDimensions();
  const isSmallScreen = windowDimensions.width < 480;
  const isMediumScreen = windowDimensions.width >= 480 && windowDimensions.width < 768;
  const isLargeScreen = windowDimensions.width >= 768;
  
  const [activeTab, setActiveTab] = useState("jobs");
  const [chatMessages, setChatMessages] = useState([
    { role: "bot", text: "Hi! I'm your ScholarConnect assistant. I can help you with:\n\n• Finding and applying for student jobs\n• Understanding application requirements\n• Explaining application statuses\n• Information about required documents\n\nHow can I assist you today?" },
  ]);
  const [chatInput, setChatInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const [jobs, setJobs] = useState([]);
  const [myApplications, setMyApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Contract Modal State
  const [contractModalVisible, setContractModalVisible] = useState(false);
  const [selectedContract, setSelectedContract] = useState(null);
  const [loadingContract, setLoadingContract] = useState(false);
  
  // Chat scroll ref
  const chatScrollRef = useRef(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      // Fetch both jobs and applications together
      const [jobsResponse, applicationsResponse] = await Promise.all([
        databaseService.getApprovedJobs(),
        applicationService.getMyApplications()
      ]);
      
      const allJobs = jobsResponse.documents || [];
      const applications = applicationsResponse.documents || [];
      
      // Get list of job IDs the student has already applied to
      const appliedJobIds = applications.map(app => app.job_id);
      
      // Filter out jobs the student has already applied to
      const availableJobs = allJobs.filter(job => !appliedJobIds.includes(job.id));
      
      setJobs(availableJobs);
      setMyApplications(applications);
    } catch (error) {
      console.error("Error fetching data:", error);
      Alert.alert("Error", "Failed to load data");
    } finally {
      setLoading(false);
    }
  };

  const fetchMyApplications = async () => {
    try {
      const response = await applicationService.getMyApplications();
      setMyApplications(response.documents || []);
    } catch (error) {
      console.error("Error fetching applications:", error);
    }
  };

  // Fetch contract details for approved application
  const fetchContractForApplication = async (applicationId) => {
    setLoadingContract(true);
    try {
      const response = await contractService.getContractByApplication(applicationId);
      if (response.success && response.contract) {
        setSelectedContract(response.contract);
        setContractModalVisible(true);
      } else {
        Alert.alert("Info", "Contract details are being processed. Please check back later.");
      }
    } catch (error) {
      console.error("Error fetching contract:", error);
      Alert.alert("Error", "Unable to load contract details. Please try again later.");
    } finally {
      setLoadingContract(false);
    }
  };

  // Handle application card click
  const handleApplicationClick = (app) => {
    if (app.status === 'approved') {
      fetchContractForApplication(app.id);
    }
  };

  const handleApply = async (jobId) => {
    const job = jobs.find(j => j.id === jobId);
    const confirmed = typeof window !== 'undefined' 
      ? window.confirm(`Are you sure you want to apply for "${job.title}" at ${job.department}?`)
      : true;
    
    if (!confirmed) return;
    
    try {
      const applicationData = {
        jobId: jobId,
        jobTitle: job.title,
        studentName: userProfile?.full_name || user?.name || user?.email,
        studentEmail: user?.email,
        studentSkills: "React, JavaScript, Web Development",
        studentExperience: "2 years of experience"
      };

      await databaseService.createApplication(applicationData);
      Alert.alert("Success", `Application submitted for ${job.title}! You can track your application in the "My Applications" tab.`);
      await fetchData();
    } catch (error) {
      console.error("Error applying:", error);
      Alert.alert("Error", error.message || "Failed to submit application");
    }
  };

  // Send message to AI chatbot via backend API
  const handleSendMessage = async () => {
    if (!chatInput.trim() || chatLoading) return;
    
    const userMessage = chatInput.trim();
    const newUserMessage = { role: "user", text: userMessage };
    
    setChatMessages((prev) => [...prev, newUserMessage]);
    setChatInput("");
    setChatLoading(true);
    
    try {
      // Get conversation history (excluding the initial bot message for cleaner context)
      const conversationHistory = chatMessages.slice(1);
      
      // Call backend API instead of Gemini directly
      const response = await chatbotService.sendMessage(userMessage, conversationHistory);
      
      if (response.success && response.response) {
        setChatMessages(prev => [...prev, { role: "bot", text: response.response }]);
      } else {
        throw new Error('Invalid response from chatbot service');
      }
    } catch (error) {
      console.error('Chat error:', error);
      setChatMessages(prev => [...prev, { 
        role: "bot", 
        text: "I apologize, but I'm having trouble connecting right now. Please try again in a moment, or contact the Student Welfare Office directly for assistance." 
      }]);
    } finally {
      setChatLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      {/* Gradient Header */}
      <LinearGradient
        colors={[colors.primary, colors.primaryLight]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.header, isSmallScreen && styles.headerMobile]}
      >
        <View style={[styles.headerContent, isSmallScreen && styles.headerContentMobile]}>
          <View style={[styles.headerLeft, isSmallScreen && styles.headerLeftMobile]}>
            <View style={[styles.avatarContainer, isSmallScreen && styles.avatarContainerMobile]}>
              <Ionicons name="school" size={isSmallScreen ? 22 : 28} color="#fff" />
            </View>
            <View style={styles.headerText}>
              <Text style={[styles.welcomeText, isSmallScreen && styles.welcomeTextMobile]}>Welcome back,</Text>
              <Text style={[styles.userName, isSmallScreen && styles.userNameMobile]} numberOfLines={1}>
                {userProfile?.full_name || user?.name || user?.email?.split('@')[0]}
              </Text>
            </View>
          </View>
          
          <View style={[styles.headerRight, isSmallScreen && styles.headerRightMobile]}>
            <TouchableOpacity 
              onPress={() => router.push('/(dashboard)/student-profile')}
              style={[styles.headerButton, isSmallScreen && styles.headerButtonMobile]}
            >
              <Ionicons name="person-circle-outline" size={isSmallScreen ? 20 : 24} color="#fff" />
            </TouchableOpacity>
            <TouchableOpacity style={[styles.headerButton, isSmallScreen && styles.headerButtonMobile]} onPress={logout}>
              <Ionicons name="log-out-outline" size={isSmallScreen ? 20 : 24} color="#fff" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Stats Cards */}
        <View style={[styles.statsRow, isSmallScreen && styles.statsRowMobile]}>
          <View style={[styles.statCard, isSmallScreen && styles.statCardMobile]}>
            <Text style={[styles.statNumber, isSmallScreen && styles.statNumberMobile]}>{jobs.length}</Text>
            <Text style={[styles.statLabel, isSmallScreen && styles.statLabelMobile]}>Available Jobs</Text>
          </View>
          <View style={[styles.statCard, isSmallScreen && styles.statCardMobile]}>
            <Text style={[styles.statNumber, isSmallScreen && styles.statNumberMobile]}>{myApplications.length}</Text>
            <Text style={[styles.statLabel, isSmallScreen && styles.statLabelMobile]}>Applications</Text>
          </View>
          <View style={[styles.statCard, isSmallScreen && styles.statCardMobile]}>
            <Text style={[styles.statNumber, isSmallScreen && styles.statNumberMobile]}>
              {myApplications.filter(a => a.status === 'approved').length}
            </Text>
            <Text style={[styles.statLabel, isSmallScreen && styles.statLabelMobile]}>Approved</Text>
          </View>
        </View>
      </LinearGradient>

      {/* Tabs */}
      <View style={[styles.tabContainer, isSmallScreen && styles.tabContainerMobile]}>
        {[
          { id: 'jobs', label: isSmallScreen ? 'Jobs' : 'Jobs', icon: 'briefcase-outline' },
          { id: 'applications', label: isSmallScreen ? 'Applications' : 'My Applications', icon: 'document-text-outline' },
          { id: 'chatbot', label: isSmallScreen ? 'AI' : 'AI Assistant', icon: 'chatbubble-ellipses-outline' },
        ].map((tab) => (
          <TouchableOpacity
            key={tab.id}
            style={[styles.tab, activeTab === tab.id && styles.activeTab, isSmallScreen && styles.tabMobile]}
            onPress={() => { 
              setActiveTab(tab.id); 
              if (tab.id === 'applications') fetchMyApplications();
            }}
          >
            <Ionicons 
              name={tab.icon} 
              size={isSmallScreen ? 18 : 20} 
              color={activeTab === tab.id ? colors.primary : colors.textMuted} 
            />
            <Text style={[styles.tabText, activeTab === tab.id && styles.activeTabText, isSmallScreen && styles.tabTextMobile]}>
              {tab.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Content */}
      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Jobs Tab */}
        {activeTab === "jobs" && (
          <View style={styles.section}>
            {loading ? (
              <View style={styles.emptyState}>
                <Ionicons name="hourglass-outline" size={48} color={colors.primary} />
                <Text style={styles.emptyText}>Loading jobs...</Text>
              </View>
            ) : jobs.length === 0 ? (
              <View style={styles.emptyState}>
                <Ionicons name="briefcase-outline" size={48} color={colors.textMuted} />
                <Text style={styles.emptyText}>No jobs available</Text>
                <Text style={styles.emptySubtext}>Check back later for new opportunities</Text>
              </View>
            ) : (
              jobs.map((job) => (
                <View key={job.id} style={styles.jobCard}>
                  <View style={styles.jobCardGradient}>
                    <View style={styles.jobHeader}>
                      <View style={styles.jobInfo}>
                        <Text style={styles.jobTitle}>{job.title}</Text>
                        <Text style={styles.jobDepartment}>{job.department}</Text>
                      </View>
                      <View style={[styles.jobTypeBadge, 
                        { backgroundColor: job.type === 'Internship' ? colors.primary : 
                          job.type === 'Part-time' ? colors.success : colors.accent }
                      ]}>
                        <Text style={styles.jobTypeText}>{job.type}</Text>
                      </View>
                    </View>
                    
                    <Text style={styles.jobDescription} numberOfLines={2}>
                      {job.description}
                    </Text>
                    
                    <View style={styles.jobFooter}>
                      <View style={styles.jobMeta}>
                        <Ionicons name="people-outline" size={16} color={colors.textSecondary} />
                        <Text style={styles.jobMetaText}>{job.applicants || 0} applicants</Text>
                      </View>
                      <TouchableOpacity 
                        style={styles.applyButton}
                        onPress={() => handleApply(job.id)}
                      >
                        <LinearGradient
                          colors={[colors.accent, colors.accentLight]}
                          start={{ x: 0, y: 0 }}
                          end={{ x: 1, y: 0 }}
                          style={styles.applyButtonGradient}
                        >
                          <Text style={styles.applyButtonText}>Apply Now</Text>
                          <Ionicons name="arrow-forward" size={16} color={colors.text} />
                        </LinearGradient>
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>
              ))
            )}
          </View>
        )}

        {/* Applications Tab */}
        {activeTab === "applications" && (
          <View style={styles.section}>
            {myApplications.length === 0 ? (
              <View style={styles.emptyState}>
                <Ionicons name="document-text-outline" size={48} color={colors.textMuted} />
                <Text style={styles.emptyText}>No applications yet</Text>
                <Text style={styles.emptySubtext}>Start applying to jobs to track your progress</Text>
              </View>
            ) : (
              myApplications.map((app) => {
                // Determine status display info
                const getStatusInfo = (status) => {
                  switch(status) {
                    case 'pending':
                      return { color: colors.warning, bg: '#FFF8E1', icon: 'time', text: 'Pending Interview', message: 'Waiting for Student Welfare to schedule your interview.' };
                    case 'endorsed':
                      return { color: colors.primary, bg: colors.backgroundLight, icon: 'arrow-forward-circle', text: 'Endorsed', message: 'You have been endorsed to the Work Supervisor for contract creation.' };
                    case 'approved':
                      return { color: colors.success, bg: '#E8F5E9', icon: 'checkmark-circle', text: 'Approved', message: 'Congratulations! Your contract has been approved by DSF. Tap to view your contract.' };
                    case 'rejected':
                      return { color: colors.error, bg: '#FFEBEE', icon: 'close-circle', text: 'Not Selected', message: 'Unfortunately, you were not selected for this position.' };
                    default:
                      return { color: colors.textMuted, bg: '#F5F5F5', icon: 'help-circle', text: status, message: '' };
                  }
                };
                const statusInfo = getStatusInfo(app.status);
                
                return (
                  <TouchableOpacity 
                    key={app.id} 
                    style={[
                      styles.applicationCard, 
                      { borderLeftColor: statusInfo.color },
                      app.status === 'approved' && styles.clickableCard
                    ]}
                    onPress={() => handleApplicationClick(app)}
                    disabled={app.status !== 'approved' || loadingContract}
                    activeOpacity={app.status === 'approved' ? 0.7 : 1}
                  >
                    <View style={styles.applicationHeader}>
                      <View style={styles.applicationInfo}>
                        <Text style={styles.applicationTitle}>{app.job_title || app.jobTitle}</Text>
                        <Text style={styles.applicationDept}>{app.department}</Text>
                      </View>
                      <View style={[styles.statusBadge, { backgroundColor: statusInfo.bg }]}>
                        <Ionicons name={statusInfo.icon} size={14} color={statusInfo.color} />
                        <Text style={[styles.statusText, { color: statusInfo.color }]}>
                          {statusInfo.text}
                        </Text>
                      </View>
                    </View>
                    
                    <Text style={styles.applicationDate}>
                      Applied: {new Date(app.applied_at || app.appliedDate).toLocaleDateString()}
                    </Text>
                    
                    {statusInfo.message && (
                      <View style={[styles.statusMessageBox, { backgroundColor: statusInfo.bg }]}>
                        <Ionicons name="information-circle" size={16} color={statusInfo.color} />
                        <Text style={[styles.statusMessage, { color: statusInfo.color }]}>
                          {statusInfo.message}
                        </Text>
                      </View>
                    )}
                    
                    {app.status === 'approved' && (
                      <View style={styles.viewContractHint}>
                        <Ionicons name="document-text" size={16} color={colors.primary} />
                        <Text style={styles.viewContractText}>Tap to view contract</Text>
                        <Ionicons name="chevron-forward" size={16} color={colors.primary} />
                      </View>
                    )}
                  </TouchableOpacity>
                );
              })
            )}
          </View>
        )}

        {/* Chatbot Tab */}
        {activeTab === "chatbot" && (
          <View style={styles.chatSection}>
            <View style={styles.chatContainer}>
              {/* Chat Header */}
              <View style={styles.chatHeader}>
                <Ionicons name="chatbubble-ellipses" size={20} color={colors.primary} />
                <Text style={styles.chatHeaderText}>ScholarConnect Assistant</Text>
                <View style={[styles.statusDot, { backgroundColor: colors.success }]} />
              </View>
              
              <ScrollView 
                style={styles.chatMessages}
                ref={chatScrollRef}
                onContentSizeChange={() => chatScrollRef.current?.scrollToEnd({ animated: true })}
              >
                {chatMessages.map((msg, index) => (
                  <View
                    key={index}
                    style={[
                      styles.messageBubble,
                      msg.role === "user" ? styles.userBubble : styles.botBubble,
                    ]}
                  >
                    {msg.role === "bot" && (
                      <View style={styles.botAvatar}>
                        <Ionicons name="sparkles" size={16} color={colors.primary} />
                      </View>
                    )}
                    <View style={[
                      styles.messageContent,
                      msg.role === "user" ? styles.userMessage : styles.botMessage
                    ]}>
                      <Text style={msg.role === "user" ? styles.userText : styles.botText}>
                        {msg.text}
                      </Text>
                    </View>
                  </View>
                ))}
                
                {/* Typing Indicator */}
                {chatLoading && (
                  <View style={[styles.messageBubble, styles.botBubble]}>
                    <View style={styles.botAvatar}>
                      <Ionicons name="sparkles" size={16} color={colors.primary} />
                    </View>
                    <View style={[styles.messageContent, styles.botMessage, styles.typingIndicator]}>
                      <TypingIndicator />
                    </View>
                  </View>
                )}
              </ScrollView>
              
              {/* Quick Actions */}
              <View style={styles.quickActions}>
                <TouchableOpacity 
                  style={styles.quickActionButton}
                  onPress={() => setChatInput("What are the requirements for new students?")}
                  disabled={chatLoading}
                >
                  <Text style={styles.quickActionText}>📋 Requirements</Text>
                </TouchableOpacity>
                <TouchableOpacity 
                  style={styles.quickActionButton}
                  onPress={() => setChatInput("What do the application statuses mean?")}
                  disabled={chatLoading}
                >
                  <Text style={styles.quickActionText}>📊 Status Info</Text>
                </TouchableOpacity>
                <TouchableOpacity 
                  style={styles.quickActionButton}
                  onPress={() => setChatInput("How do I apply for a job?")}
                  disabled={chatLoading}
                >
                  <Text style={styles.quickActionText}>💼 How to Apply</Text>
                </TouchableOpacity>
              </View>
              
              <View style={styles.chatInputContainer}>
                <TextInput
                  style={[styles.chatInput, chatLoading && styles.chatInputDisabled]}
                  placeholder="Ask about jobs, requirements, application status..."
                  placeholderTextColor={colors.textMuted}
                  value={chatInput}
                  onChangeText={setChatInput}
                  onSubmitEditing={handleSendMessage}
                  editable={!chatLoading}
                  multiline={true}
                  maxLength={500}
                />
                <TouchableOpacity 
                  onPress={handleSendMessage}
                  disabled={chatLoading || !chatInput.trim()}
                  style={[chatLoading && styles.sendButtonDisabled]}
                >
                  <LinearGradient
                    colors={chatLoading || !chatInput.trim() 
                      ? [colors.textMuted, colors.textMuted] 
                      : [colors.primary, colors.primaryLight]}
                    style={styles.sendButton}
                  >
                    {chatLoading ? (
                      <Ionicons name="hourglass-outline" size={20} color="#fff" />
                    ) : (
                      <Ionicons name="send" size={20} color="#fff" />
                    )}
                  </LinearGradient>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        )}
        
        <View style={{ height: 30 }} />
      </ScrollView>

      {/* Contract Modal */}
      <Modal
        visible={contractModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setContractModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[
            styles.modalContainer,
            isSmallScreen && styles.modalContainerMobile
          ]}>
            {/* Modal Header */}
            <View style={styles.modalHeader}>
              <View style={styles.modalTitleContainer}>
                <Ionicons name="document-text" size={24} color={colors.primary} />
                <Text style={styles.modalTitle}>Approved Contract</Text>
              </View>
              <TouchableOpacity 
                style={styles.modalCloseButton}
                onPress={() => setContractModalVisible(false)}
              >
                <Ionicons name="close" size={24} color={colors.text} />
              </TouchableOpacity>
            </View>

            {/* Modal Content */}
            <ScrollView 
              style={styles.modalContent}
              showsVerticalScrollIndicator={true}
              contentContainerStyle={styles.modalScrollContent}
            >
              {loadingContract ? (
                <View style={styles.modalLoading}>
                  <Ionicons name="hourglass-outline" size={48} color={colors.primary} />
                  <Text style={styles.loadingText}>Loading contract details...</Text>
                </View>
              ) : selectedContract ? (
                <View style={styles.contractDetails}>
                  {/* Contract Status Badge */}
                  <View style={styles.contractStatusBadge}>
                    <Ionicons name="checkmark-circle" size={20} color={colors.success} />
                    <Text style={styles.contractStatusText}>DSF Approved</Text>
                  </View>

                  {/* Job Information */}
                  <View style={styles.contractSection}>
                    <Text style={styles.contractSectionTitle}>
                      <Ionicons name="briefcase-outline" size={18} color={colors.primary} /> Job Information
                    </Text>
                    <View style={styles.contractField}>
                      <Text style={styles.contractLabel}>Position:</Text>
                      <Text style={styles.contractValue}>{selectedContract.job_title}</Text>
                    </View>
                    <View style={styles.contractField}>
                      <Text style={styles.contractLabel}>Department:</Text>
                      <Text style={styles.contractValue}>{selectedContract.department}</Text>
                    </View>
                    <View style={styles.contractField}>
                      <Text style={styles.contractLabel}>Supervisor:</Text>
                      <Text style={styles.contractValue}>{selectedContract.supervisor_name}</Text>
                    </View>
                  </View>

                  {/* Work Schedule */}
                  <View style={styles.contractSection}>
                    <Text style={styles.contractSectionTitle}>
                      <Ionicons name="time-outline" size={18} color={colors.primary} /> Work Schedule
                    </Text>
                    <View style={styles.contractField}>
                      <Text style={styles.contractLabel}>Working Hours:</Text>
                      <Text style={styles.contractValue}>{selectedContract.working_hours} hours/week</Text>
                    </View>
                    {selectedContract.start_date && (
                      <View style={styles.contractField}>
                        <Text style={styles.contractLabel}>Start Date:</Text>
                        <Text style={styles.contractValue}>
                          {new Date(selectedContract.start_date).toLocaleDateString()}
                        </Text>
                      </View>
                    )}
                    {selectedContract.end_date && (
                      <View style={styles.contractField}>
                        <Text style={styles.contractLabel}>End Date:</Text>
                        <Text style={styles.contractValue}>
                          {new Date(selectedContract.end_date).toLocaleDateString()}
                        </Text>
                      </View>
                    )}
                  </View>

                  {/* Academic Load */}
                  <View style={styles.contractSection}>
                    <Text style={styles.contractSectionTitle}>
                      <Ionicons name="school-outline" size={18} color={colors.primary} /> Academic Load
                    </Text>
                    <View style={styles.contractField}>
                      <Text style={styles.contractLabel}>Unit Load:</Text>
                      <Text style={styles.contractValue}>{selectedContract.unit_load || 'N/A'} units</Text>
                    </View>
                    {selectedContract.allowed_units && (
                      <View style={styles.contractField}>
                        <Text style={styles.contractLabel}>Allowed Units:</Text>
                        <Text style={styles.contractValue}>{selectedContract.allowed_units} units</Text>
                      </View>
                    )}
                  </View>

                  {/* Tasks and Responsibilities */}
                  <View style={styles.contractSection}>
                    <Text style={styles.contractSectionTitle}>
                      <Ionicons name="list-outline" size={18} color={colors.primary} /> Tasks & Responsibilities
                    </Text>
                    <Text style={styles.contractTasksText}>{selectedContract.tasks}</Text>
                  </View>

                  {/* Additional Terms */}
                  {selectedContract.additional_terms && (
                    <View style={styles.contractSection}>
                      <Text style={styles.contractSectionTitle}>
                        <Ionicons name="document-outline" size={18} color={colors.primary} /> Additional Terms
                      </Text>
                      <Text style={styles.contractTasksText}>{selectedContract.additional_terms}</Text>
                    </View>
                  )}

                  {/* DSF Notes */}
                  {selectedContract.dsf_notes && (
                    <View style={styles.contractSection}>
                      <Text style={styles.contractSectionTitle}>
                        <Ionicons name="chatbubble-outline" size={18} color={colors.primary} /> DSF Notes
                      </Text>
                      <Text style={styles.contractTasksText}>{selectedContract.dsf_notes}</Text>
                    </View>
                  )}

                  {/* Approval Information */}
                  <View style={styles.contractSection}>
                    <Text style={styles.contractSectionTitle}>
                      <Ionicons name="checkmark-done-outline" size={18} color={colors.success} /> Approval Details
                    </Text>
                    {selectedContract.dsf_approved_at && (
                      <View style={styles.contractField}>
                        <Text style={styles.contractLabel}>Approved On:</Text>
                        <Text style={styles.contractValue}>
                          {new Date(selectedContract.dsf_approved_at).toLocaleDateString()}
                        </Text>
                      </View>
                    )}
                    {selectedContract.dsf_approved_by_name && (
                      <View style={styles.contractField}>
                        <Text style={styles.contractLabel}>Approved By:</Text>
                        <Text style={styles.contractValue}>{selectedContract.dsf_approved_by_name}</Text>
                      </View>
                    )}
                  </View>

                  {/* Contract ID */}
                  <View style={styles.contractFooter}>
                    <Text style={styles.contractIdText}>Contract ID: #{selectedContract.id}</Text>
                    <Text style={styles.contractDateText}>
                      Created: {new Date(selectedContract.created_at).toLocaleDateString()}
                    </Text>
                  </View>
                </View>
              ) : (
                <View style={styles.modalLoading}>
                  <Ionicons name="alert-circle-outline" size={48} color={colors.error} />
                  <Text style={styles.loadingText}>Unable to load contract details</Text>
                </View>
              )}
            </ScrollView>

            {/* Modal Footer */}
            <View style={styles.modalFooter}>
              <TouchableOpacity 
                style={styles.modalCloseButtonLarge}
                onPress={() => setContractModalVisible(false)}
              >
                <Text style={styles.modalCloseButtonText}>Close</Text>
              </TouchableOpacity>
            </View>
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
  header: {
    paddingTop: Platform.OS === 'ios' ? 50 : 30,
    paddingHorizontal: 20,
    paddingBottom: 20,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
  },
  headerMobile: {
    paddingTop: Platform.OS === 'ios' ? 44 : 20,
    paddingHorizontal: 12,
    paddingBottom: 16,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  headerContentMobile: {
    marginBottom: 12,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  headerLeftMobile: {
    flex: 1,
    marginRight: 8,
  },
  avatarContainer: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  avatarContainerMobile: {
    width: 38,
    height: 38,
    borderRadius: 19,
    marginRight: 8,
  },
  headerText: {
    justifyContent: 'center',
    flex: 1,
  },
  welcomeText: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 14,
  },
  welcomeTextMobile: {
    fontSize: 11,
  },
  userName: {
    color: '#fff',
    fontSize: 20,
    fontWeight: 'bold',
  },
  userNameMobile: {
    fontSize: 16,
  },
  headerRight: {
    flexDirection: 'row',
    gap: 10,
  },
  headerRightMobile: {
    gap: 6,
  },
  headerButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerButtonMobile: {
    width: 34,
    height: 34,
    borderRadius: 17,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 10,
  },
  statsRowMobile: {
    marginTop: 6,
  },
  statCard: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 15,
    padding: 15,
    marginHorizontal: 5,
    alignItems: 'center',
  },
  statCardMobile: {
    borderRadius: 10,
    padding: 10,
    marginHorizontal: 3,
  },
  statNumber: {
    color: '#fff',
    fontSize: 24,
    fontWeight: 'bold',
  },
  statNumberMobile: {
    fontSize: 18,
  },
  statLabel: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 12,
    marginTop: 4,
    textAlign: 'center',
  },
  statLabelMobile: {
    fontSize: 10,
    marginTop: 2,
  },
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: colors.background,
    marginHorizontal: 20,
    marginTop: -15,
    borderRadius: 15,
    padding: 5,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 5,
  },
  tabContainerMobile: {
    marginHorizontal: 12,
    marginTop: -12,
    borderRadius: 12,
    padding: 4,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 12,
    gap: 6,
  },
  tabMobile: {
    paddingVertical: 10,
    borderRadius: 10,
    gap: 4,
    flexDirection: 'column',
  },
  activeTab: {
    backgroundColor: colors.backgroundLight,
  },
  tabText: {
    fontSize: 12,
    color: colors.textMuted,
    fontWeight: '500',
  },
  tabTextMobile: {
    fontSize: 10,
  },
  activeTabText: {
    color: colors.primary,
    fontWeight: '600',
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  section: {
    flex: 1,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
    backgroundColor: colors.background,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
  },
  emptyText: {
    fontSize: 16,
    color: colors.text,
    fontWeight: '600',
    marginTop: 15,
  },
  emptySubtext: {
    fontSize: 14,
    color: colors.textMuted,
    marginTop: 5,
    textAlign: 'center',
  },
  jobCard: {
    marginBottom: 15,
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: colors.background,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 3,
    borderWidth: 1,
    borderColor: colors.border,
  },
  jobCardGradient: {
    padding: 20,
  },
  jobHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  jobInfo: {
    flex: 1,
    marginRight: 10,
  },
  jobTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: colors.text,
  },
  jobDepartment: {
    fontSize: 14,
    color: colors.textSecondary,
    marginTop: 4,
  },
  jobTypeBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  jobTypeText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  jobDescription: {
    fontSize: 14,
    color: colors.textSecondary,
    lineHeight: 20,
    marginBottom: 15,
  },
  jobFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  jobMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  jobMetaText: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  applyButton: {
    borderRadius: 25,
    overflow: 'hidden',
  },
  applyButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 10,
    gap: 8,
  },
  applyButtonText: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '600',
  },
  applicationCard: {
    backgroundColor: colors.background,
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderLeftWidth: 4,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 5,
    elevation: 2,
    borderWidth: 1,
    borderColor: colors.border,
  },
  applicationHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  applicationInfo: {
    flex: 1,
  },
  applicationTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: colors.text,
  },
  applicationDept: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 2,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 15,
    gap: 4,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
  },
  applicationDate: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 10,
  },
  successMessage: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 10,
    marginTop: 12,
    gap: 8,
  },
  statusMessageBox: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 10,
    marginTop: 12,
    gap: 8,
  },
  statusMessage: {
    flex: 1,
    fontSize: 13,
    fontWeight: '500',
  },
  successText: {
    flex: 1,
    fontSize: 13,
    color: colors.success,
  },
  chatSection: {
    flex: 1,
  },
  chatContainer: {
    backgroundColor: colors.background,
    borderRadius: 20,
    padding: 15,
    minHeight: 450,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chatHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingBottom: 12,
    marginBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    gap: 8,
  },
  chatHeaderText: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
    flex: 1,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  chatMessages: {
    flex: 1,
    marginBottom: 10,
    maxHeight: 280,
  },
  messageBubble: {
    flexDirection: 'row',
    marginBottom: 12,
    alignItems: 'flex-end',
  },
  userBubble: {
    justifyContent: 'flex-end',
  },
  botBubble: {
    justifyContent: 'flex-start',
  },
  botAvatar: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: colors.backgroundLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
  },
  messageContent: {
    maxWidth: '75%',
    padding: 12,
    borderRadius: 16,
  },
  userMessage: {
    backgroundColor: colors.primary,
    borderBottomRightRadius: 4,
  },
  botMessage: {
    backgroundColor: colors.backgroundLight,
    borderBottomLeftRadius: 4,
  },
  userText: {
    color: '#fff',
    fontSize: 14,
  },
  botText: {
    color: colors.text,
    fontSize: 14,
  },
  chatInputContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 10,
  },
  chatInput: {
    flex: 1,
    backgroundColor: colors.backgroundLight,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 14,
    borderWidth: 1,
    borderColor: colors.border,
    color: colors.text,
    maxHeight: 100,
  },
  chatInputDisabled: {
    backgroundColor: '#F5F5F5',
    color: colors.textMuted,
  },
  sendButton: {
    width: 45,
    height: 45,
    borderRadius: 22.5,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendButtonDisabled: {
    opacity: 0.6,
  },
  // Quick Actions
  quickActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
    paddingTop: 8,
  },
  quickActionButton: {
    backgroundColor: colors.backgroundLight,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  quickActionText: {
    fontSize: 12,
    color: colors.text,
    fontWeight: '500',
  },
  // Typing Indicator
  typingIndicator: {
    paddingVertical: 16,
  },
  typingDots: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  typingDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.primary,
    opacity: 0.4,
  },
  typingDot1: {
    opacity: 0.4,
  },
  typingDot2: {
    opacity: 0.6,
  },
  typingDot3: {
    opacity: 0.8,
  },
  // Clickable Card Styles
  clickableCard: {
    cursor: 'pointer',
  },
  viewContractHint: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    gap: 6,
  },
  viewContractText: {
    color: colors.primary,
    fontSize: 14,
    fontWeight: '500',
  },
  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContainer: {
    backgroundColor: colors.background,
    borderRadius: 20,
    width: '100%',
    maxWidth: 600,
    maxHeight: '90%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 10,
  },
  modalContainerMobile: {
    maxWidth: '100%',
    maxHeight: '95%',
    borderRadius: 16,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  modalTitleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: colors.text,
  },
  modalCloseButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.backgroundLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    flex: 1,
  },
  modalScrollContent: {
    padding: 20,
  },
  modalLoading: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
  },
  loadingText: {
    fontSize: 16,
    color: colors.textSecondary,
    marginTop: 15,
  },
  contractDetails: {
    gap: 20,
  },
  contractStatusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: '#E8F5E9',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    gap: 8,
  },
  contractStatusText: {
    color: colors.success,
    fontSize: 14,
    fontWeight: '600',
  },
  contractSection: {
    backgroundColor: colors.backgroundLight,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  contractSectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 12,
  },
  contractField: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    flexWrap: 'wrap',
  },
  contractLabel: {
    fontSize: 14,
    color: colors.textSecondary,
    fontWeight: '500',
    flex: 1,
  },
  contractValue: {
    fontSize: 14,
    color: colors.text,
    fontWeight: '600',
    flex: 2,
    textAlign: 'right',
  },
  contractTasksText: {
    fontSize: 14,
    color: colors.text,
    lineHeight: 22,
  },
  contractFooter: {
    alignItems: 'center',
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    marginTop: 10,
  },
  contractIdText: {
    fontSize: 12,
    color: colors.textMuted,
    fontWeight: '500',
  },
  contractDateText: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 4,
  },
  modalFooter: {
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  modalCloseButtonLarge: {
    backgroundColor: colors.primary,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  modalCloseButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});
