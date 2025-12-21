import { StyleSheet } from "react-native";

// Professional Blue, Yellow, White Theme
const colors = {
  primary: '#0066CC',
  primaryLight: '#3399FF',
  accent: '#FFB800',
  accentLight: '#FFD54F',
  background: '#FFFFFF',
  backgroundLight: '#F0F7FF',
  backgroundCard: '#FFFFFF',
  text: '#1A365D',
  textSecondary: '#4A6FA5',
  textMuted: '#64748B',
  border: '#D4E5F7',
  success: '#28a745',
  error: '#dc3545',
  warning: '#FFB800',
};

export default StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.backgroundLight,
    padding: 20,
  },

  // Header
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
    paddingVertical: 10,
  },
  headerLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: "bold",
    color: colors.text,
  },
  subtitle: {
    fontSize: 16,
    color: colors.textSecondary,
  },
  logoutButton: {
    backgroundColor: colors.error,
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 6,
  },
  logoutText: {
    color: "#fff",
    fontWeight: "600",
  },

  // Tabs
  tabContainer: {
    flexDirection: "row",
    justifyContent: "space-around",
    backgroundColor: colors.backgroundCard,
    borderRadius: 10,
    elevation: 2,
    shadowColor: colors.primary,
    shadowOpacity: 0.1,
    shadowRadius: 4,
    marginBottom: 20,
  },
  tabButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: "center",
  },
  tabText: {
    fontSize: 16,
    color: colors.textSecondary,
  },
  activeTab: {
    backgroundColor: colors.primary,
  },
  activeTabText: {
    color: "#fff",
    fontWeight: "600",
  },

  // Content
  content: {
    flex: 1,
  },

  // Job Cards
  card: {
    backgroundColor: colors.backgroundCard,
    borderRadius: 10,
    padding: 16,
    marginBottom: 15,
    shadowColor: colors.primary,
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: colors.text,
  },
  cardSubtitle: {
    color: colors.textSecondary,
    fontSize: 14,
  },
  badge: {
    backgroundColor: colors.primary,
    color: "#fff",
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 6,
    fontSize: 12,
  },
  cardFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  status: {
    fontSize: 14,
    color: colors.success,
  },
  applyButton: {
    backgroundColor: colors.accent,
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 6,
  },
  applyText: {
    color: colors.text,
    fontWeight: "600",
  },

  // Chatbot
  chatContainer: {
    flex: 1,
    backgroundColor: colors.backgroundCard,
    borderRadius: 10,
    padding: 10,
  },
  chatMessages: {
    maxHeight: 400,
    marginBottom: 10,
  },
  messageBubble: {
    borderRadius: 10,
    padding: 10,
    marginVertical: 5,
    maxWidth: "80%",
  },
  userBubble: {
    backgroundColor: colors.primary,
    alignSelf: "flex-end",
  },
  botBubble: {
    backgroundColor: colors.backgroundLight,
    alignSelf: "flex-start",
  },
  userText: {
    color: "#fff",
  },
  botText: {
    color: colors.text,
  },
  chatInputContainer: {
    flexDirection: "row",
    alignItems: "center",
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: 8,
  },
  chatInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 20,
    paddingHorizontal: 15,
    paddingVertical: 8,
    marginRight: 8,
    backgroundColor: colors.backgroundLight,
  },
  sendButton: {
    backgroundColor: colors.primary,
    borderRadius: 20,
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  sendText: {
    color: "#fff",
    fontWeight: "600",
  },

  // Resume
  resumeContainer: {
    backgroundColor: colors.backgroundCard,
    borderRadius: 10,
    padding: 20,
  },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    padding: 10,
    marginBottom: 10,
    fontSize: 14,
    backgroundColor: colors.backgroundLight,
    color: colors.text,
  },
  textArea: {
    height: 100,
    textAlignVertical: 'top',
  },
  generateButton: {
    backgroundColor: colors.primary,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: "center",
  },
  generateText: {
    color: "#fff",
    fontWeight: "600",
  },

  // Profile Page Specific Styles
  profileImageSection: {
    alignItems: 'center',
    paddingVertical: 20,
    backgroundColor: colors.backgroundCard,
    marginBottom: 10,
    borderRadius: 10,
  },
  profileImageContainer: {
    position: 'relative',
    marginBottom: 10,
  },
  profileImage: {
    width: 120,
    height: 120,
    borderRadius: 60,
    borderWidth: 3,
    borderColor: colors.primary,
  },
  profileImagePlaceholder: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: colors.backgroundLight,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: colors.border,
  },
  cameraIcon: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: colors.accent,
    borderRadius: 15,
    width: 30,
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileImageText: {
    color: colors.textSecondary,
    fontSize: 12,
  },
  section: {
    backgroundColor: colors.backgroundCard,
    padding: 20,
    marginBottom: 10,
    borderRadius: 10,
    shadowColor: colors.primary,
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 1,
    borderWidth: 1,
    borderColor: colors.border,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: colors.text,
    marginBottom: 15,
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 15,
    paddingVertical: 8,
    backgroundColor: colors.backgroundLight,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.primary,
  },
  addButtonText: {
    color: colors.primary,
    marginLeft: 5,
    fontWeight: '500',
    fontSize: 14,
  },
  rowInputs: {
    flexDirection: 'row',
    marginBottom: 15,
  },
  skillsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 10,
  },
  skillTag: {
    backgroundColor: colors.backgroundLight,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    marginRight: 8,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: colors.primary,
  },
  skillText: {
    color: colors.primary,
    fontSize: 12,
    fontWeight: '500',
  },
  expCard: {
    backgroundColor: colors.backgroundLight,
    padding: 15,
    borderRadius: 8,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: colors.border,
  },
  expCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  expCardTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
  },
  inputWithIcon: {
    position: 'relative',
    marginBottom: 15,
  },
  inputIcon: {
    position: 'absolute',
    left: 12,
    top: 15,
    zIndex: 1,
  },
  resumeUpload: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
    borderWidth: 2,
    borderColor: colors.primary,
    borderStyle: 'dashed',
    borderRadius: 8,
    backgroundColor: colors.backgroundLight,
  },
  resumeUploaded: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    backgroundColor: colors.backgroundLight,
  },
  resumeText: {
    flex: 1,
    marginLeft: 10,
    color: colors.text,
    fontSize: 14,
  },
  resumeAction: {
    color: colors.primary,
    fontWeight: '500',
    fontSize: 14,
  },
  actionButtons: {
    padding: 20,
    backgroundColor: colors.backgroundCard,
    marginTop: 10,
    borderRadius: 10,
    shadowColor: colors.primary,
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 1,
  },
  saveButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    padding: 15,
    borderRadius: 8,
    marginBottom: 10,
  },
  disabledButton: {
    opacity: 0.7,
  },
  saveButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  cancelButton: {
    alignItems: 'center',
    padding: 15,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.backgroundLight,
  },
  cancelButtonText: {
    color: colors.textSecondary,
    fontSize: 16,
  },
});
