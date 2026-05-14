import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, Modal, ScrollView, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { userService } from '../lib/api';

const colors = {
    primary: '#0066CC',
    primaryLight: '#3399FF',
    background: '#FFFFFF',
    backgroundLight: '#F0F7FF',
    text: '#1A365D',
    textSecondary: '#4A6FA5',
    textMuted: '#64748B',
    border: '#D4E5F7',
    success: '#28a745',
    error: '#dc3545',
    accent: '#FFB800',
};

const GlobalSearch = ({ visible, onClose, onSelectResult }) => {
    const [query, setQuery] = useState('');
    const [results, setResults] = useState({ students: [], jobs: [], supervisors: [] });
    const [loading, setLoading] = useState(false);
    const [activeTab, setActiveTab] = useState('all');
    const [searched, setSearched] = useState(false);

    // Debounce search
    useEffect(() => {
        if (query.length < 2) {
            setResults({ students: [], jobs: [], supervisors: [] });
            setSearched(false);
            return;
        }

        const timer = setTimeout(() => {
            performSearch();
        }, 300);

        return () => clearTimeout(timer);
    }, [query]);

    const performSearch = async () => {
        if (query.length < 2) return;

        setLoading(true);
        try {
            const response = await userService.search(query);
            setResults(response.results || { students: [], jobs: [], supervisors: [] });
            setSearched(true);
        } catch (error) {
            console.error('Search error:', error);
            setResults({ students: [], jobs: [], supervisors: [] });
        } finally {
            setLoading(false);
        }
    };

    const handleSelect = (type, item) => {
        if (onSelectResult) {
            onSelectResult(type, item);
        }
        onClose();
    };

    const clearSearch = () => {
        setQuery('');
        setResults({ students: [], jobs: [], supervisors: [] });
        setSearched(false);
    };

    const getResultCount = () => {
        return (results.students?.length || 0) + (results.jobs?.length || 0) + (results.supervisors?.length || 0);
    };

    const renderStudentItem = (student) => (
        <TouchableOpacity 
            key={`student-${student.id}`} 
            style={styles.resultItem}
            onPress={() => handleSelect('student', student)}
        >
            <View style={[styles.resultIcon, { backgroundColor: colors.primary + '20' }]}>
                <Ionicons name="person" size={20} color={colors.primary} />
            </View>
            <View style={styles.resultInfo}>
                <Text style={styles.resultName}>{student.full_name}</Text>
                <Text style={styles.resultDetail}>{student.student_id} • {student.email}</Text>
                {student.major && <Text style={styles.resultMeta}>{student.major}</Text>}
            </View>
            {student.active_contracts > 0 && (
                <View style={styles.activeTag}>
                    <Text style={styles.activeTagText}>Active</Text>
                </View>
            )}
            <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
        </TouchableOpacity>
    );

    const renderJobItem = (job) => (
        <TouchableOpacity 
            key={`job-${job.id}`} 
            style={styles.resultItem}
            onPress={() => handleSelect('job', job)}
        >
            <View style={[styles.resultIcon, { backgroundColor: colors.accent + '20' }]}>
                <Ionicons name="briefcase" size={20} color={colors.accent} />
            </View>
            <View style={styles.resultInfo}>
                <Text style={styles.resultName}>{job.title}</Text>
                <Text style={styles.resultDetail}>{job.department} • {job.type}</Text>
                {job.supervisor_name && <Text style={styles.resultMeta}>By: {job.supervisor_name}</Text>}
            </View>
            <View style={[styles.statusTag, { 
                backgroundColor: job.status === 'approved' ? colors.success + '20' : colors.textMuted + '20' 
            }]}>
                <Text style={[styles.statusTagText, { 
                    color: job.status === 'approved' ? colors.success : colors.textMuted 
                }]}>
                    {job.status}
                </Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
        </TouchableOpacity>
    );

    const renderSupervisorItem = (supervisor) => (
        <TouchableOpacity 
            key={`supervisor-${supervisor.id}`} 
            style={styles.resultItem}
            onPress={() => handleSelect('supervisor', supervisor)}
        >
            <View style={[styles.resultIcon, { backgroundColor: colors.success + '20' }]}>
                <Ionicons name="business" size={20} color={colors.success} />
            </View>
            <View style={styles.resultInfo}>
                <Text style={styles.resultName}>{supervisor.full_name}</Text>
                <Text style={styles.resultDetail}>{supervisor.department}</Text>
                <Text style={styles.resultMeta}>
                    {supervisor.total_jobs} jobs • {supervisor.active_students} students
                </Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
        </TouchableOpacity>
    );

    return (
        <Modal
            visible={visible}
            animationType="fade"
            transparent={true}
            onRequestClose={onClose}
        >
            <View style={styles.modalOverlay}>
                <View style={styles.searchContainer}>
                    {/* Search Header */}
                    <View style={styles.searchHeader}>
                        <View style={styles.searchInputContainer}>
                            <Ionicons name="search" size={20} color={colors.textSecondary} />
                            <TextInput
                                style={styles.searchInput}
                                placeholder="Search students, jobs, supervisors..."
                                placeholderTextColor={colors.textMuted}
                                value={query}
                                onChangeText={setQuery}
                                autoFocus
                            />
                            {query.length > 0 && (
                                <TouchableOpacity onPress={clearSearch}>
                                    <Ionicons name="close-circle" size={20} color={colors.textMuted} />
                                </TouchableOpacity>
                            )}
                        </View>
                        <TouchableOpacity style={styles.cancelButton} onPress={onClose}>
                            <Text style={styles.cancelButtonText}>Cancel</Text>
                        </TouchableOpacity>
                    </View>

                    {/* Filter Tabs */}
                    {searched && getResultCount() > 0 && (
                        <View style={styles.filterTabs}>
                            <TouchableOpacity 
                                style={[styles.filterTab, activeTab === 'all' && styles.filterTabActive]}
                                onPress={() => setActiveTab('all')}
                            >
                                <Text style={[styles.filterTabText, activeTab === 'all' && styles.filterTabTextActive]}>
                                    All ({getResultCount()})
                                </Text>
                            </TouchableOpacity>
                            {results.students?.length > 0 && (
                                <TouchableOpacity 
                                    style={[styles.filterTab, activeTab === 'students' && styles.filterTabActive]}
                                    onPress={() => setActiveTab('students')}
                                >
                                    <Ionicons name="person" size={14} color={activeTab === 'students' ? colors.primary : colors.textMuted} />
                                    <Text style={[styles.filterTabText, activeTab === 'students' && styles.filterTabTextActive]}>
                                        Students ({results.students.length})
                                    </Text>
                                </TouchableOpacity>
                            )}
                            {results.jobs?.length > 0 && (
                                <TouchableOpacity 
                                    style={[styles.filterTab, activeTab === 'jobs' && styles.filterTabActive]}
                                    onPress={() => setActiveTab('jobs')}
                                >
                                    <Ionicons name="briefcase" size={14} color={activeTab === 'jobs' ? colors.primary : colors.textMuted} />
                                    <Text style={[styles.filterTabText, activeTab === 'jobs' && styles.filterTabTextActive]}>
                                        Jobs ({results.jobs.length})
                                    </Text>
                                </TouchableOpacity>
                            )}
                            {results.supervisors?.length > 0 && (
                                <TouchableOpacity 
                                    style={[styles.filterTab, activeTab === 'supervisors' && styles.filterTabActive]}
                                    onPress={() => setActiveTab('supervisors')}
                                >
                                    <Ionicons name="business" size={14} color={activeTab === 'supervisors' ? colors.primary : colors.textMuted} />
                                    <Text style={[styles.filterTabText, activeTab === 'supervisors' && styles.filterTabTextActive]}>
                                        Supervisors ({results.supervisors.length})
                                    </Text>
                                </TouchableOpacity>
                            )}
                        </View>
                    )}

                    {/* Results */}
                    <ScrollView style={styles.resultsContainer} showsVerticalScrollIndicator={false}>
                        {loading && (
                            <View style={styles.loadingContainer}>
                                <ActivityIndicator size="large" color={colors.primary} />
                                <Text style={styles.loadingText}>Searching...</Text>
                            </View>
                        )}

                        {!loading && query.length < 2 && (
                            <View style={styles.emptyState}>
                                <Ionicons name="search-outline" size={48} color={colors.textMuted} />
                                <Text style={styles.emptyTitle}>Search ScholarConnect</Text>
                                <Text style={styles.emptyText}>
                                    Find students, jobs, or work supervisors by name, ID, email, or department
                                </Text>
                            </View>
                        )}

                        {!loading && searched && getResultCount() === 0 && (
                            <View style={styles.emptyState}>
                                <Ionicons name="alert-circle-outline" size={48} color={colors.textMuted} />
                                <Text style={styles.emptyTitle}>No results found</Text>
                                <Text style={styles.emptyText}>
                                    Try different keywords or check the spelling
                                </Text>
                            </View>
                        )}

                        {!loading && searched && (
                            <>
                                {/* Students Section */}
                                {(activeTab === 'all' || activeTab === 'students') && results.students?.length > 0 && (
                                    <View style={styles.resultSection}>
                                        {activeTab === 'all' && (
                                            <View style={styles.sectionHeader}>
                                                <Ionicons name="people" size={18} color={colors.primary} />
                                                <Text style={styles.sectionTitle}>Students</Text>
                                            </View>
                                        )}
                                        {results.students.map(renderStudentItem)}
                                    </View>
                                )}

                                {/* Jobs Section */}
                                {(activeTab === 'all' || activeTab === 'jobs') && results.jobs?.length > 0 && (
                                    <View style={styles.resultSection}>
                                        {activeTab === 'all' && (
                                            <View style={styles.sectionHeader}>
                                                <Ionicons name="briefcase" size={18} color={colors.accent} />
                                                <Text style={styles.sectionTitle}>Jobs</Text>
                                            </View>
                                        )}
                                        {results.jobs.map(renderJobItem)}
                                    </View>
                                )}

                                {/* Supervisors Section */}
                                {(activeTab === 'all' || activeTab === 'supervisors') && results.supervisors?.length > 0 && (
                                    <View style={styles.resultSection}>
                                        {activeTab === 'all' && (
                                            <View style={styles.sectionHeader}>
                                                <Ionicons name="business" size={18} color={colors.success} />
                                                <Text style={styles.sectionTitle}>Work Supervisors</Text>
                                            </View>
                                        )}
                                        {results.supervisors.map(renderSupervisorItem)}
                                    </View>
                                )}
                            </>
                        )}

                        <View style={{ height: 20 }} />
                    </ScrollView>
                </View>
            </View>
        </Modal>
    );
};

const styles = StyleSheet.create({
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'flex-start',
    },
    searchContainer: {
        backgroundColor: colors.background,
        borderBottomLeftRadius: 20,
        borderBottomRightRadius: 20,
        maxHeight: '85%',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 5 },
        shadowOpacity: 0.2,
        shadowRadius: 10,
        elevation: 10,
    },
    searchHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 15,
        paddingTop: 50,
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
        gap: 12,
    },
    searchInputContainer: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.backgroundLight,
        borderRadius: 12,
        paddingHorizontal: 14,
        height: 48,
        gap: 10,
    },
    searchInput: {
        flex: 1,
        fontSize: 16,
        color: colors.text,
    },
    cancelButton: {
        paddingHorizontal: 10,
    },
    cancelButtonText: {
        fontSize: 16,
        color: colors.primary,
        fontWeight: '500',
    },
    filterTabs: {
        flexDirection: 'row',
        paddingHorizontal: 15,
        paddingVertical: 10,
        gap: 8,
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
        flexWrap: 'wrap',
    },
    filterTab: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 20,
        backgroundColor: colors.backgroundLight,
        gap: 4,
    },
    filterTabActive: {
        backgroundColor: colors.primary + '20',
    },
    filterTabText: {
        fontSize: 13,
        color: colors.textMuted,
        fontWeight: '500',
    },
    filterTabTextActive: {
        color: colors.primary,
        fontWeight: '600',
    },
    resultsContainer: {
        maxHeight: 500,
    },
    loadingContainer: {
        padding: 40,
        alignItems: 'center',
    },
    loadingText: {
        marginTop: 12,
        fontSize: 14,
        color: colors.textSecondary,
    },
    emptyState: {
        padding: 40,
        alignItems: 'center',
    },
    emptyTitle: {
        fontSize: 18,
        fontWeight: '600',
        color: colors.text,
        marginTop: 15,
    },
    emptyText: {
        fontSize: 14,
        color: colors.textMuted,
        textAlign: 'center',
        marginTop: 8,
        paddingHorizontal: 20,
    },
    resultSection: {
        padding: 15,
    },
    sectionHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        marginBottom: 12,
    },
    sectionTitle: {
        fontSize: 14,
        fontWeight: '600',
        color: colors.textSecondary,
    },
    resultItem: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.background,
        borderRadius: 12,
        padding: 12,
        marginBottom: 8,
        borderWidth: 1,
        borderColor: colors.border,
        gap: 12,
    },
    resultIcon: {
        width: 44,
        height: 44,
        borderRadius: 22,
        justifyContent: 'center',
        alignItems: 'center',
    },
    resultInfo: {
        flex: 1,
    },
    resultName: {
        fontSize: 15,
        fontWeight: '600',
        color: colors.text,
    },
    resultDetail: {
        fontSize: 13,
        color: colors.textSecondary,
        marginTop: 2,
    },
    resultMeta: {
        fontSize: 12,
        color: colors.textMuted,
        marginTop: 2,
    },
    activeTag: {
        backgroundColor: colors.success + '20',
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 10,
    },
    activeTagText: {
        fontSize: 11,
        fontWeight: '600',
        color: colors.success,
    },
    statusTag: {
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 10,
    },
    statusTagText: {
        fontSize: 11,
        fontWeight: '600',
        textTransform: 'capitalize',
    },
});

export default GlobalSearch;

