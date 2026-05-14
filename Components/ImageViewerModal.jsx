import React, { useState } from 'react'
import { View, Modal, TouchableOpacity, Image, Text, StyleSheet, Dimensions, ScrollView, Platform } from 'react-native'
import { Ionicons } from '@expo/vector-icons'

const { width, height } = Dimensions.get('window')

const ImageViewerModal = ({ visible, imageUri, title, onClose }) => {
    const [zoomLevel, setZoomLevel] = useState(1)

    if (!imageUri) return null

    const handleZoomIn = () => setZoomLevel(prev => Math.min(prev + 0.5, 4))
    const handleZoomOut = () => setZoomLevel(prev => Math.max(prev - 0.5, 0.5))
    const handleResetZoom = () => setZoomLevel(1)

    return (
        <Modal visible={visible} transparent animationType="fade">
            <View style={styles.overlay}>
                <View style={styles.header}>
                    <Text style={styles.title} numberOfLines={1}>{title || 'Document'}</Text>
                    <View style={styles.controls}>
                        <TouchableOpacity style={styles.zoomBtn} onPress={handleZoomOut}>
                            <Ionicons name="remove-circle" size={28} color="#fff" />
                        </TouchableOpacity>
                        <TouchableOpacity style={styles.zoomLabel} onPress={handleResetZoom}>
                            <Text style={styles.zoomText}>{Math.round(zoomLevel * 100)}%</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={styles.zoomBtn} onPress={handleZoomIn}>
                            <Ionicons name="add-circle" size={28} color="#fff" />
                        </TouchableOpacity>
                        <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
                            <Ionicons name="close-circle" size={32} color="#fff" />
                        </TouchableOpacity>
                    </View>
                </View>
                <ScrollView
                    style={styles.scrollView}
                    contentContainerStyle={styles.scrollContent}
                    showsHorizontalScrollIndicator={true}
                    showsVerticalScrollIndicator={true}
                >
                    {Platform.OS === 'web' ? (
                        <div style={{
                            display: 'flex',
                            justifyContent: 'center',
                            alignItems: 'center',
                            minHeight: height - 100,
                            transform: `scale(${zoomLevel})`,
                            transformOrigin: 'center center',
                        }}>
                            <img
                                src={imageUri}
                                alt={title}
                                style={{ maxWidth: width - 40, maxHeight: height - 120, objectFit: 'contain' }}
                            />
                        </div>
                    ) : (
                        <View style={{ transform: [{ scale: zoomLevel }] }}>
                            <Image
                                source={{ uri: imageUri }}
                                style={styles.image}
                                resizeMode="contain"
                            />
                        </View>
                    )}
                </ScrollView>
            </View>
        </Modal>
    )
}

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.95)',
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        paddingVertical: 12,
        paddingTop: Platform.OS === 'ios' ? 50 : 40,
        backgroundColor: 'rgba(0,0,0,0.8)',
    },
    title: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '600',
        flex: 1,
    },
    controls: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    zoomBtn: { padding: 4 },
    zoomLabel: { minWidth: 50, alignItems: 'center' },
    zoomText: { color: '#fff', fontSize: 14 },
    closeBtn: { padding: 4 },
    scrollView: {
        flex: 1,
    },
    scrollContent: {
        flexGrow: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    image: {
        width: width - 40,
        height: height - 120,
    },
})

export default ImageViewerModal
