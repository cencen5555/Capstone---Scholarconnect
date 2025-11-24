import React, { useState } from "react";
import { View, Text, StyleSheet, Image, ScrollView, TextInput, TouchableOpacity } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";


const DepartmentDashboard = ({ navigation }) => {
  const [showPostForm, setShowPostForm] = useState(false);
  const router = useRouter();

  const applicants = [
    { id: 1, name: "John Doe", job: "Web Developer Intern", status: "Pending", email: "john@email.com" },
    { id: 2, name: "Jane Smith", job: "Research Assistant", status: "Pending", email: "jane@email.com" },
  ];

  const postedJobs = [
    { id: 1, title: "Web Developer Intern", applicants: 5, status: "Active" },
    { id: 2, title: "Research Assistant", applicants: 3, status: "Active" },
  ];

  return (
    <ScrollView contentContainerStyle={styles.container}>
      //Header
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View>
            <Text style={styles.title}>Department Head Dashboard</Text>
            <Text style={styles.subtitle}>Manage job postings and applications</Text>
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

      {/* Post Button */}
      <TouchableOpacity
        style={styles.addButton}
        onPress={() => setShowPostForm(!showPostForm)}
      >
        <Ionicons name="add-circle-outline" size={20} color="#fff" />
        <Text style={styles.addButtonText}>Post New Job</Text>
      </TouchableOpacity>

      {/* Post Form */}
      {showPostForm && (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Post New Job</Text>
          <Text style={styles.cardDesc}>Create a new job opportunity for students</Text>

          <TextInput
            style={styles.input}
            placeholder="Job Title (e.g. Web Developer Intern)"
          />
          <TextInput
            style={styles.input}
            placeholder="Job Type (e.g. Internship)"
          />
          <TextInput
            style={[styles.input, { height: 100 }]}
            placeholder="Job Description"
            multiline
          />

          <View style={styles.row}>
            <TouchableOpacity style={styles.submitButton}>
              <Text style={styles.submitText}>Submit for Approval</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.cancelButton}
              onPress={() => setShowPostForm(false)}
            >
              <Text style={styles.cancelText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* Posted Jobs */}
      <Text style={styles.sectionTitle}>Your Posted Jobs</Text>
      {postedJobs.map((job) => (
        <View key={job.id} style={styles.card}>
          <View style={styles.cardHeader}>
            <Text style={styles.cardTitle}>{job.title}</Text>
            <Text style={styles.badge}>{job.status}</Text>
          </View>
          <Text style={styles.cardDesc}>{job.applicants} applicants</Text>
        </View>
      ))}

      {/* Applicants */}
      <Text style={styles.sectionTitle}>Recent Applicants</Text>
      {applicants.map((app) => (
        <View key={app.id} style={styles.card}>
          <Text style={styles.applicantName}>{app.name}</Text>
          <Text style={styles.applicantEmail}>{app.email}</Text>
          <Text>Applied for: <Text style={styles.highlight}>{app.job}</Text></Text>

          <View style={styles.row}>
            <TouchableOpacity style={styles.acceptBtn}>
              <Ionicons name="checkmark" size={16} color="#fff" />
              <Text style={styles.acceptText}>Accept</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.rejectBtn}>
              <Ionicons name="close" size={16} color="#fff" />
              <Text style={styles.rejectText}>Reject</Text>
            </TouchableOpacity>
          </View>
        </View>
      ))}
    </ScrollView>
  );
};

export default DepartmentDashboard;

const styles = StyleSheet.create({
  container: {
    padding: 20,
    backgroundColor: "#f8f9fa",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
  },
  headerLeft: {
    flexDirection: "row",
    alignItems: "center",
  },
  logo: {
    width: 50,
    height: 50,
    marginRight: 10,
  },
  title: {
    fontSize: 20,
    fontWeight: "700",
    color: "#007bff",
  },
  subtitle: {
    color: "#666",
  },
  logoutButton: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#007bff",
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  logoutText: {
    color: "#007bff",
    marginLeft: 5,
  },
  addButton: {
    flexDirection: "row",
    backgroundColor: "#007bff",
    padding: 12,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 15,
  },
  addButtonText: {
    color: "#fff",
    fontWeight: "600",
    marginLeft: 6,
  },
  card: {
    backgroundColor: "#fff",
    borderRadius: 10,
    padding: 15,
    marginBottom: 15,
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  cardTitle: {
    fontWeight: "700",
    fontSize: 16,
    color: "#333",
  },
  cardDesc: {
    color: "#555",
    marginTop: 5,
  },
  badge: {
    backgroundColor: "#007bff",
    color: "#fff",
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
    fontSize: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "700",
    marginVertical: 10,
  },
  input: {
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    marginBottom: 10,
    backgroundColor: "#fff",
  },
  row: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 10,
    marginTop: 10,
  },
  submitButton: {
    backgroundColor: "#007bff",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 8,
  },
  submitText: {
    color: "#fff",
    fontWeight: "600",
  },
  cancelButton: {
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  cancelText: {
    color: "#555",
  },
  applicantName: {
    fontWeight: "700",
    fontSize: 16,
  },
  applicantEmail: {
    color: "#666",
    marginBottom: 4,
  },
  highlight: {
    color: "#007bff",
  },
  acceptBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "green",
    padding: 8,
    borderRadius: 6,
    marginRight: 8,
  },
  rejectBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "red",
    padding: 8,
    borderRadius: 6,
  },
  acceptText: {
    color: "#fff",
    marginLeft: 4,
  },
  rejectText: {
    color: "#fff",
    marginLeft: 4,
  },
});
