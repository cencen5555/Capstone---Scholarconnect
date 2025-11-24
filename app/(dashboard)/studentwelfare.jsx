import React, { useState } from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";

const WelfareDashboard = () => {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState("pending-jobs");

  const pendingJobs = [
    { id: 1, title: "Web Developer Intern", department: "Computer Science", submittedBy: "Dr. Smith" },
    { id: 2, title: "Lab Assistant", department: "Chemistry", submittedBy: "Prof. Johnson" },
  ];

  const applicants = [
    { id: 1, name: "John Doe", job: "Web Developer Intern", department: "CS", status: "Pending Review" },
    { id: 2, name: "Jane Smith", job: "Research Assistant", department: "Science", status: "Pending Review" },
    { id: 3, name: "Mike Johnson", job: "Marketing Intern", department: "Business", status: "Pending Review" },
  ];

  const approvedJobs = [
    { id: 1, title: "Research Assistant", department: "Science Lab", applicants: 8, status: "Active" },
    { id: 2, title: "Marketing Intern", department: "Business", applicants: 5, status: "Active" },
  ];

  return (
    <ScrollView style={styles.screen}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View>
            <Text style={styles.title}>Student Welfare Dashboard</Text>
            <Text style={styles.subtitle}>Oversee job postings and applications</Text>
          </View>
        </View>

        <TouchableOpacity
          style={styles.logoutButton}
          onPress={() => router.replace("/login")}
        >
          <Ionicons name="log-out-outline" size={18} color="#007bff" />
          <Text style={styles.logoutText}>Logout</Text>
        </TouchableOpacity>
      </View>

      {/* Tabs */}
      <View style={styles.tabs}>
        <TouchableOpacity
          onPress={() => setActiveTab("pending-jobs")}
          style={[styles.tabButton, activeTab === "pending-jobs" && styles.activeTab]}
        >
          <Text style={[styles.tabText, activeTab === "pending-jobs" && styles.activeTabText]}>
            Pending Jobs
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => setActiveTab("applicants")}
          style={[styles.tabButton, activeTab === "applicants" && styles.activeTab]}
        >
          <Text style={[styles.tabText, activeTab === "applicants" && styles.activeTabText]}>
            Applicants
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => setActiveTab("approved-jobs")}
          style={[styles.tabButton, activeTab === "approved-jobs" && styles.activeTab]}
        >
          <Text style={[styles.tabText, activeTab === "approved-jobs" && styles.activeTabText]}>
            Approved Jobs
          </Text>
        </TouchableOpacity>
      </View>

      {/* Content */}
      <View style={{ marginTop: 12 }}>
        {activeTab === "pending-jobs" && (
          <>
            {pendingJobs.map((job) => (
              <View key={job.id} style={styles.card}>
                <View style={styles.cardContent}>
                  <View>
                    <Text style={styles.cardTitle}>{job.title}</Text>
                    <Text style={styles.cardInfo}>Department: {job.department}</Text>
                    <Text style={styles.cardInfo}>
                      Submitted by:{" "}
                      <Text style={{ fontWeight: "600", color: "#007bff" }}>{job.submittedBy}</Text>
                    </Text>
                  </View>

                  <View style={styles.rowButtons}>
                    <TouchableOpacity style={[styles.btn, styles.greenBtn]}>
                      <Ionicons name="checkmark-outline" size={16} color="#fff" />
                      <Text style={styles.btnTextWhite}>Approve</Text>
                    </TouchableOpacity>

                    <TouchableOpacity style={[styles.btn, styles.redBtn]}>
                      <Ionicons name="close-outline" size={16} color="#fff" />
                      <Text style={styles.btnTextWhite}>Reject</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            ))}
          </>
        )}

        {activeTab === "applicants" && (
          <>
            {applicants.map((a) => (
              <View key={a.id} style={styles.card}>
                <View style={styles.cardContent}>
                  <View>
                    <Text style={styles.cardTitle}>{a.name}</Text>
                    <Text style={styles.cardInfo}>
                      Applied for: <Text style={{ color: "#007bff", fontWeight: "600" }}>{a.job}</Text>
                    </Text>
                    <Text style={styles.cardInfo}>Department: {a.department}</Text>

                    <View style={styles.badge}>
                      <Text style={styles.badgeText}>{a.status}</Text>
                    </View>
                  </View>

                  <View style={styles.rowButtons}>
                    <TouchableOpacity style={[styles.btn, styles.greenBtn]}>
                      <Ionicons name="checkmark-outline" size={16} color="#fff" />
                      <Text style={styles.btnTextWhite}>Approve</Text>
                    </TouchableOpacity>

                    <TouchableOpacity style={[styles.btn, styles.redBtn]}>
                      <Ionicons name="close-outline" size={16} color="#fff" />
                      <Text style={styles.btnTextWhite}>Reject</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            ))}
          </>
        )}

        {activeTab === "approved-jobs" && (
          <>
            {approvedJobs.map((job) => (
              <View key={job.id} style={styles.card}>
                <View style={styles.cardContent}>
                  <View>
                    <Text style={styles.cardTitle}>{job.title}</Text>
                    <Text style={styles.cardInfo}>{job.department}</Text>
                    <Text style={styles.cardInfo}>{job.applicants} applicants</Text>
                  </View>

                  <TouchableOpacity style={styles.outlineBtn}>
                    <Text style={styles.outlineBtnText}>View Details</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </>
        )}
      </View>
    </ScrollView>
  );
};

export default WelfareDashboard;

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    padding: 18,
    backgroundColor: "#f7f9ff",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  title: {
    fontSize: 22,
    fontWeight: "700",
    color: "#0a0a0a",
  },
  subtitle: {
    color: "#666",
  },
  logoutButton: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#007bff",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    gap: 6,
  },
  logoutText: {
    color: "#007bff",
    fontWeight: "600",
  },

  tabs: {
    flexDirection: "row",
    backgroundColor: "#e6ecf5",
    borderRadius: 10,
    marginBottom: 10,
  },
  tabButton: {
    flex: 1,
    paddingVertical: 12,
    alignItems: "center",
  },
  activeTab: {
    backgroundColor: "#007bff",
    borderRadius: 10,
  },
  tabText: {
    color: "#444",
    fontSize: 14,
  },
  activeTabText: {
    color: "#fff",
    fontWeight: "700",
  },

  card: {
    backgroundColor: "#fff",
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#d5dcef",
  },
  cardContent: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: "600",
  },
  cardInfo: {
    color: "#666",
    marginTop: 2,
  },

  rowButtons: {
    flexDirection: "row",
    gap: 8,
  },
  btn: {
    flexDirection: "row",
    gap: 4,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 8,
    alignItems: "center",
  },
  greenBtn: {
    backgroundColor: "#28a745",
  },
  redBtn: {
    backgroundColor: "#dc3545",
  },
  btnTextWhite: {
    color: "#fff",
    fontWeight: "600",
  },

  badge: {
    alignSelf: "flex-start",
    backgroundColor: "#eef5ff",
    borderColor: "#007bff",
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    marginTop: 4,
  },
  badgeText: {
    fontSize: 12,
    color: "#007bff",
  },

  outlineBtn: {
    borderWidth: 1,
    borderColor: "#007bff",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    height: 36,
    justifyContent: "center",
  },
  outlineBtnText: {
    color: "#007bff",
    fontWeight: "600",
  },
});