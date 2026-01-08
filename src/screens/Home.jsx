import { View, Text, StyleSheet, TouchableOpacity, Modal, TextInput, FlatList, Alert, BackHandler } from 'react-native';
import { useState, useEffect } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { useProfile, useChats, useCreateChat } from '../hooks/Auth';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SafeAreaView } from 'react-native-safe-area-context';
import Chat from './Chat';

export default function Home({ user, setUser }) {
    const [profileModalVisible, setProfileModalVisible] = useState(false);
    const [menuModalVisible, setMenuModalVisible] = useState(false);
    const [newChatModalVisible, setNewChatModalVisible] = useState(false);
    const [newChatUsername, setNewChatUsername] = useState('');
    const [selectedChatId, setSelectedChatId] = useState(null);
    
    const { data: profileData } = useProfile();
    const { data: chatsData, refetch: refetchChats } = useChats();
    const createChatMutation = useCreateChat();
    
    // Handle Android back button - close modals or do nothing (don't exit app)
    useEffect(() => {
        const backHandler = BackHandler.addEventListener('hardwareBackPress', () => {
            if (profileModalVisible) {
                setProfileModalVisible(false);
                return true;
            }
            if (menuModalVisible) {
                setMenuModalVisible(false);
                return true;
            }
            if (newChatModalVisible) {
                setNewChatModalVisible(false);
                return true;
            }
            // If no modal is open, prevent exit (return true)
            return true;
        });
        
        return () => backHandler.remove();
    }, [profileModalVisible, menuModalVisible, newChatModalVisible]);
    
    const profile = profileData?.data?.user;
    const chats = chatsData?.data?.chats || [];

    const handleLogout = async () => {
        await AsyncStorage.removeItem('token');
        await AsyncStorage.removeItem('user');
        setUser(null);
        setMenuModalVisible(false);
    };

    const handleCreateChat = () => {
        if (!newChatUsername.trim()) {
            Alert.alert('Xato', 'Iltimos username kiriting');
            return;
        }

        createChatMutation.mutate(newChatUsername, {
            onSuccess: (data) => {
                if (data.success) {
                    Alert.alert('Success', data.message || 'Chat yaratildi');
                    setNewChatUsername('');
                    setNewChatModalVisible(false);
                    setMenuModalVisible(false);
                    refetchChats(); // Refresh chat list
                } else {
                    Alert.alert('Xato', data.message || 'Chat yaratilmadi');
                }
            },
            onError: (err) => {
                Alert.alert('Xato', err.response?.data?.message || 'Foydalanuvchi topilmadi');
            }
        });
    };

    const formatTime = (timestamp) => {
        if (!timestamp) return '';
        // Parse timestamp as UTC and convert to local time
        const date = new Date(timestamp.replace(' ', 'T') + 'Z');
        const hours = date.getHours().toString().padStart(2, '0');
        const minutes = date.getMinutes().toString().padStart(2, '0');
        return `${hours}:${minutes}`;
    };

    const renderChatItem = ({ item }) => {
        const participants = item.participant_names?.split(',') || [];
        const usernames = item.participant_usernames?.split(',') || [];
        
        // Find the other participant (not current user)
        const otherParticipantIndex = usernames.findIndex(u => u !== user?.username);
        const chatName = participants[otherParticipantIndex] || 'Unknown';

        return (
            <TouchableOpacity 
                style={styles.chatItem}
                onPress={() => setSelectedChatId(item.id)}
            >
                <View style={styles.chatAvatar}>
                    <Ionicons name="person-circle" size={50} color="#007AFF" />
                    
                </View>
                <View style={styles.chatContent}>
                    <View style={styles.chatHeader}>
                        <Text style={styles.chatName}>{chatName}</Text>
                        {item.last_message_time && (
                            <Text style={styles.chatTime}>{formatTime(item.last_message_time)}</Text>
                        )}
                    </View>
                    <Text style={styles.chatLastMessage} numberOfLines={1}>
                        {item.last_message || 'No messages yet'}
                    </Text>
                </View>
            </TouchableOpacity>
        );
    };

    // If chat is selected, show Chat screen
    if (selectedChatId) {
        return <Chat chatId={selectedChatId} user={user} onBack={() => setSelectedChatId(null)} />;
    }

    return (
        <SafeAreaView style={styles.container}>
            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity 
                    style={styles.userSection}
                    onPress={() => setProfileModalVisible(true)}
                >
                    <Ionicons name="person-circle" size={40} color="#007AFF" />
                    <Text style={styles.username}>{user?.username || 'User'}</Text>
                </TouchableOpacity>

                <TouchableOpacity onPress={() => setMenuModalVisible(true)}>
                    <Ionicons name="ellipsis-vertical" size={24} color="#333" />
                </TouchableOpacity>
            </View>

            {/* Chat List */}
            <FlatList
                data={chats}
                keyExtractor={(item) => item.id.toString()}
                renderItem={renderChatItem}
                ListEmptyComponent={
                    <View style={styles.emptyContainer}>
                        <Text style={styles.emptyText}>No chats yet</Text>
                    </View>
                }
            />

            {/* Profile Modal */}
            <Modal
                visible={profileModalVisible}
                transparent={true}
                animationType="slide"
                onRequestClose={() => setProfileModalVisible(false)}
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>Profile</Text>
                            <TouchableOpacity onPress={() => setProfileModalVisible(false)}>
                                <Ionicons name="close" size={24} color="#333" />
                            </TouchableOpacity>
                        </View>
                        
                        {profile && (
                            <View style={styles.profileInfo}>
                              
                                <View style={styles.profileItem}>
                                    <Text style={styles.profileLabel}>Username:</Text>
                                    <Text style={styles.profileValue}>{profile.username}</Text>
                                </View>
                                <View style={styles.profileItem}>
                                    <Text style={styles.profileLabel}>Name:</Text>
                                    <Text style={styles.profileValue}>{profile.name}</Text>
                                </View>
                                <View style={styles.profileItem}>
                                    <Text style={styles.profileLabel}>Phone:</Text>
                                    <Text style={styles.profileValue}>{profile.phone}</Text>
                                </View>
                                <View style={styles.profileItem}>
                                    <Text style={styles.profileLabel}>Created:</Text>
                                    <Text style={styles.profileValue}>{profile.created_at}</Text>
                                </View>
                            </View>
                        )}
                    </View>
                </View>
            </Modal>

            {/* Menu Modal */}
            <Modal
                visible={menuModalVisible}
                transparent={true}
                animationType="fade"
                onRequestClose={() => setMenuModalVisible(false)}
            >
                <TouchableOpacity 
                    style={styles.menuOverlay}
                    activeOpacity={1}
                    onPress={() => setMenuModalVisible(false)}
                >
                    <View style={styles.menuContent}>
                        <TouchableOpacity 
                            style={styles.menuItem}
                            onPress={() => {
                                setMenuModalVisible(false);
                                setNewChatModalVisible(true);
                            }}
                        >
                            <Ionicons name="add-circle-outline" size={24} color="#007AFF" />
                            <Text style={styles.menuItemText}>New Chat</Text>
                        </TouchableOpacity>
                        
                        <TouchableOpacity 
                            style={styles.menuItem}
                            onPress={handleLogout}
                        >
                            <Ionicons name="log-out-outline" size={24} color="#FF3B30" />
                            <Text style={[styles.menuItemText, { color: '#FF3B30' }]}>Logout</Text>
                        </TouchableOpacity>
                    </View>
                </TouchableOpacity>
            </Modal>

            {/* New Chat Modal */}
            <Modal
                visible={newChatModalVisible}
                transparent={true}
                animationType="slide"
                onRequestClose={() => setNewChatModalVisible(false)}
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>New Chat</Text>
                            <TouchableOpacity onPress={() => setNewChatModalVisible(false)}>
                                <Ionicons name="close" size={24} color="#333" />
                            </TouchableOpacity>
                        </View>
                        
                        <TextInput
                            style={styles.input}
                            placeholder="Enter username"
                            value={newChatUsername}
                            onChangeText={setNewChatUsername}
                            autoCapitalize="none"
                        />
                        
                        <TouchableOpacity 
                            style={styles.createButton}
                            onPress={handleCreateChat}
                        >
                            <Text style={styles.createButtonText}>Create Chat</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#fff',
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 15,
        borderBottomWidth: 1,
        borderBottomColor: '#e0e0e0',
        marginTop:30,
    },
    userSection: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
    },
    username: {
        fontSize: 16,
        fontWeight: '600',
        color: '#333',
    },
    chatItem: {
        flexDirection: 'row',
        padding: 15,
        borderBottomWidth: 1,
        borderBottomColor: '#e0e0e0',
    },
    chatAvatar: {
        marginRight: 15,
    },
    chatContent: {
        flex: 1,
    },
    chatHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 5,
    },
    chatName: {
        fontSize: 16,
        fontWeight: '600',
        color: '#333',
    },
    chatTime: {
        fontSize: 12,
        color: '#999',
    },
    chatLastMessage: {
        fontSize: 14,
        color: '#666',
    },
    emptyContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        marginTop: 50,
    },
    emptyText: {
        fontSize: 16,
        color: '#999',
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    modalContent: {
        backgroundColor: '#fff',
        borderRadius: 12,
        padding: 20,
        width: '90%',
        maxWidth: 400,
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 20,
    },
    modalTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        color: '#333',
    },
    profileInfo: {
        gap: 15,
    },
    profileItem: {
        flexDirection: 'row',
        justifyContent: 'space-between',
    },
    profileLabel: {
        fontSize: 16,
        fontWeight: '600',
        color: '#666',
    },
    profileValue: {
        fontSize: 16,
        color: '#333',
    },
    menuOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.3)',
        justifyContent: 'flex-start',
        alignItems: 'flex-end',
    },
    menuContent: {
        backgroundColor: '#fff',
        borderRadius: 8,
        marginTop: 60,
        marginRight: 15,
        minWidth: 200,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.25,
        shadowRadius: 3.84,
        elevation: 5,
    },
    menuItem: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 15,
        gap: 10,
    },
    menuItemText: {
        fontSize: 16,
        color: '#333',
    },
    input: {
        borderWidth: 1,
        borderColor: '#ddd',
        borderRadius: 8,
        padding: 15,
        marginBottom: 15,
        fontSize: 16,
        backgroundColor: '#f9f9f9',
    },
    createButton: {
        backgroundColor: '#007AFF',
        padding: 15,
        borderRadius: 8,
        alignItems: 'center',
    },
    createButtonText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: 'bold',
    },
});
