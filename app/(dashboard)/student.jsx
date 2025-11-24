import React, { useState } from "react";
import { View, Text, TextInput, TouchableOpacity, ScrollView, Image, StyleSheet } from "react-native";
import { useRouter } from "expo-router";
import { useUser } from "../../hooks/useUser";

import styles from '../../Components/styles'


export default function StudentDashboard() {
  const { logout, user } = useUser();
  const router = useRouter();
  const [activeTab, setActiveTab] = useState("jobs");
  const [chatMessages, setChatMessages] = useState([
    { role: "bot", text: "Hi! I'm here to help you find the perfect job opportunity. What are you looking for?" },
  ]);
  const [chatInput, setChatInput] = useState("");

  const jobs = [
    { id: 1, title: "Web Developer Intern", company: "Tech Corp", type: "Part-time", status: "Open" },
    { id: 2, title: "Research Assistant", company: "Science Lab", type: "Full-time", status: "Open" },
    { id: 3, title: "Marketing Intern", company: "Creative Agency", type: "Part-time", status: "Open" },
    { id: 4, title: "Data Analyst", company: "Analytics Co", type: "Full-time", status: "Open" },
  ];

  const handleSendMessage = () => {
    if (!chatInput.trim()) return;
    setChatMessages((prev) => [
      ...prev,
      { role: "user", text: chatInput },
      { role: "bot", text: "That's a great question! Let me help you with that..." },
    ]);
    setChatInput("");
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View>
            <Text style={styles.headerTitle}>Student Dashboard</Text>
            <Text style={styles.subtitle}>Welcome back {user.email}</Text>
          </View>
        </View>
        <TouchableOpacity style={styles.logoutButton} onPress={ logout }>
          <Text style={styles.logoutText}>Logout</Text>
        </TouchableOpacity>
      </View>

      {/* Tab */}
      <View style={styles.tabContainer}>
        <TouchableOpacity
          style={[styles.tabButton, activeTab === "jobs" && styles.activeTab]}
          onPress={() => setActiveTab("jobs")}
        >
          <Text style={[styles.tabText, activeTab === "jobs" && styles.activeTabText]}>Jobs</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tabButton, activeTab === "chatbot" && styles.activeTab]}
          onPress={() => setActiveTab("chatbot")}
        >
          <Text style={[styles.tabText, activeTab === "chatbot" && styles.activeTabText]}>Chatbot</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tabButton, activeTab === "resume" && styles.activeTab]}
          onPress={() => setActiveTab("resume")}
        >
          <Text style={[styles.tabText, activeTab === "resume" && styles.activeTabText]}>Resume</Text>
        </TouchableOpacity>
      </View>

      {/* Tab Content */}
      <ScrollView style={styles.content}>
        {activeTab === "jobs" && (
          <View>
            {jobs.map((job) => (
              <View key={job.id} style={styles.card}>
                <View style={styles.cardHeader}>
                  <View>
                    <Text style={styles.cardTitle}>{job.title}</Text>
                    <Text style={styles.cardSubtitle}>{job.company}</Text>
                  </View>
                  <Text style={styles.badge}>{job.type}</Text>
                </View>
                <View style={styles.cardFooter}>
                  <Text style={styles.status}>{job.status}</Text>
                  <TouchableOpacity style={styles.applyButton}>
                    <Text style={styles.applyText}>Apply Now</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </View>
        )}

        {activeTab === "chatbot" && (
          <View style={styles.chatContainer}>
            <ScrollView style={styles.chatMessages}>
              {chatMessages.map((msg, index) => (
                <View
                  key={index}
                  style={[
                    styles.messageBubble,
                    msg.role === "user" ? styles.userBubble : styles.botBubble,
                  ]}
                >
                  <Text style={msg.role === "user" ? styles.userText : styles.botText}>
                    {msg.text}
                  </Text>
                </View>
              ))}
            </ScrollView>
            <View style={styles.chatInputContainer}>
              <TextInput
                style={styles.chatInput}
                placeholder="Type your message..."
                value={chatInput}
                onChangeText={setChatInput}
                onSubmitEditing={handleSendMessage}
              />
              <TouchableOpacity style={styles.sendButton} onPress={handleSendMessage}>
                <Text style={styles.sendText}>Send</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {activeTab === "resume" && (
          <View style={styles.resumeContainer}>
            <TextInput placeholder="Full Name" style={styles.input} />
            <TextInput placeholder="Email" keyboardType="email-address" style={styles.input} />
            <TextInput placeholder="Skills" style={styles.input} />
            <TextInput
              placeholder="Experience Summary"
              multiline
              numberOfLines={4}
              style={[styles.input, styles.textArea]}
            />
            <TouchableOpacity style={styles.generateButton}>
              <Text style={styles.generateText}>Generate Resume</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
    </View>
  );
}