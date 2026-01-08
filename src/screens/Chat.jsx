import { View, Text, StyleSheet, FlatList, TextInput, TouchableOpacity, KeyboardAvoidingView, Platform, BackHandler } from 'react-native';
import { useState, useEffect } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { useChatDetails, useChatMessages, useSendMessage } from '../hooks/Auth';
import { useQueryClient } from '@tanstack/react-query';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

export default function Chat({ chatId, user, onBack }) {
    const [messageText, setMessageText] = useState('');
    const insets = useSafeAreaInsets();
    
    const { data: chatData } = useChatDetails(chatId);
    const { data: messagesData, refetch } = useChatMessages(chatId, 50, 0);
    const sendMessageMutation = useSendMessage();
    const queryClient = useQueryClient();
    
    // Handle Android back button
    useEffect(() => {
        const backHandler = BackHandler.addEventListener('hardwareBackPress', () => {
            onBack();
            return true; // Prevent default behavior
        });
        
        return () => backHandler.remove();
    }, [onBack]);
    
    const chat = chatData?.data?.chat;
    const messages = messagesData?.data?.messages || [];
    
    // Sort messages by ID (descending) so newest is first, inverted will show correctly
    const sortedMessages = [...messages].sort((a, b) => b.id - a.id);
    
    // Get chat name (other participant's name)
    const getChatName = () => {
        if (!chat) return 'Chat';
        const participants = chat.participant_names?.split(',') || [];
        const usernames = chat.participant_usernames?.split(',') || [];
        const otherParticipantIndex = usernames.findIndex(u => u !== user?.username);
        return participants[otherParticipantIndex] || 'Unknown';
    };

    const handleSendMessage = () => {
        if (!messageText.trim()) return;

        sendMessageMutation.mutate(
            { chatId, content: messageText },
            {
                onSuccess: () => {
                    setMessageText('');
                    refetch(); // Refresh messages
                    // Also invalidate queries to update
                    queryClient.invalidateQueries(['messages', chatId]);
                    queryClient.invalidateQueries(['chats']);
                },
                onError: (err) => {
                    console.log('Send message error:', err);
                }
            }
        );
    };

    const formatMessageTime = (timestamp) => {
        if (!timestamp) return '';
        // Parse timestamp as UTC and convert to local time
        const date = new Date(timestamp.replace(' ', 'T') + 'Z');
        const hours = date.getHours().toString().padStart(2, '0');
        const minutes = date.getMinutes().toString().padStart(2, '0');
        return `${hours}:${minutes}`;
    };

    const renderMessage = ({ item }) => {
        const isMyMessage = item.sender_id === user?.id;
        
        return (
            <View style={[
                styles.messageContainer,
                isMyMessage ? styles.myMessageContainer : styles.otherMessageContainer
            ]}>
                {!isMyMessage && (
                    <Text style={styles.senderName}>{item.sender_name}</Text>
                )}
                <View style={[
                    styles.messageBubble,
                    isMyMessage ? styles.myMessage : styles.otherMessage
                ]}>
                    <Text style={[
                        styles.messageText,
                        isMyMessage ? styles.myMessageText : styles.otherMessageText
                    ]}>
                        {item.content}
                    </Text>
                    <Text style={[
                        styles.messageTime,
                        isMyMessage ? styles.myMessageTime : styles.otherMessageTime
                    ]}>
                        {formatMessageTime(item.sent_at)}
                    </Text>
                </View>
            </View>
        );
    };

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <KeyboardAvoidingView 
                style={styles.container}
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                keyboardVerticalOffset={0}
            >
                {/* Header */}
                <View style={styles.header}>
                    <TouchableOpacity onPress={onBack} style={styles.backButton}>
                        <Ionicons name="arrow-back" size={24} color="#007AFF" />
                    </TouchableOpacity>
                    <View style={styles.headerInfo}>
                        <Ionicons name="person-circle" size={35} color="#007AFF" />
                        <Text style={styles.chatName}>{getChatName()}</Text>
                    </View>
                    <View style={{ width: 40 }} />
                </View>

                {/* Messages List */}
                <FlatList
                    data={sortedMessages}
                    keyExtractor={(item) => item.id.toString()}
                    renderItem={renderMessage}
                    inverted={true}
                    contentContainerStyle={styles.messagesList}
                    ListEmptyComponent={
                        <View style={styles.emptyContainer}>
                            <Text style={styles.emptyText}>Xabarlar yo'q</Text>
                            <Text style={styles.emptySubtext}>Birinchi bo'lib xabar yozing!</Text>
                        </View>
                    }
                />

                {/* Message Input */}
                <View style={[styles.inputContainer, { paddingBottom: insets.bottom }]}>
                    <TextInput
                        style={styles.input}
                        placeholder="Xabar yozing..."
                        value={messageText}
                        onChangeText={setMessageText}
                        multiline
                        maxLength={1000}
                    />
                    <TouchableOpacity 
                        style={[
                            styles.sendButton,
                            !messageText.trim() && styles.sendButtonDisabled
                        ]}
                        onPress={handleSendMessage}
                        disabled={!messageText.trim()}
                    >
                        <Ionicons 
                            name="send" 
                            size={20} 
                            color={messageText.trim() ? '#fff' : '#999'} 
                        />
                    </TouchableOpacity>
                </View>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#f5f5f5',
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: 10,
        backgroundColor: '#fff',
        borderBottomWidth: 1,
        borderBottomColor: '#e0e0e0',
    },
    backButton: {
        padding: 5,
    },
    headerInfo: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
    },
    chatName: {
        fontSize: 18,
        fontWeight: '600',
        color: '#333',
    },
    messagesList: {
        padding: 10,
        flexGrow: 1,
    },
    messageContainer: {
        marginVertical: 5,
        maxWidth: '80%',
    },
    myMessageContainer: {
        alignSelf: 'flex-end',
    },
    otherMessageContainer: {
        alignSelf: 'flex-start',
    },
    senderName: {
        fontSize: 12,
        color: '#666',
        marginBottom: 3,
        marginLeft: 10,
    },
    messageBubble: {
        padding: 10,
        borderRadius: 15,
        maxWidth: '100%',
    },
    myMessage: {
        backgroundColor: '#007AFF',
        borderBottomRightRadius: 5,
    },
    otherMessage: {
        backgroundColor: '#fff',
        borderBottomLeftRadius: 5,
    },
    messageText: {
        fontSize: 16,
        marginBottom: 3,
    },
    myMessageText: {
        color: '#fff',
    },
    otherMessageText: {
        color: '#333',
    },
    messageTime: {
        fontSize: 11,
        alignSelf: 'flex-end',
    },
    myMessageTime: {
        color: 'rgba(255,255,255,0.7)',
    },
    otherMessageTime: {
        color: '#999',
    },
    inputContainer: {
        flexDirection: 'row',
        padding: 10,
        backgroundColor: '#fff',
        borderTopWidth: 1,
        borderTopColor: '#e0e0e0',
        alignItems: 'flex-end',
    },
    input: {
        flex: 1,
        backgroundColor: '#f5f5f5',
        borderRadius: 20,
        paddingHorizontal: 15,
        paddingVertical: 10,
        marginRight: 10,
        fontSize: 16,
        maxHeight: 100,
    },
    sendButton: {
        backgroundColor: '#007AFF',
        width: 40,
        height: 40,
        borderRadius: 20,
        justifyContent: 'center',
        alignItems: 'center',
    },
    sendButtonDisabled: {
        backgroundColor: '#e0e0e0',
    },
    emptyContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        marginTop: 100,
    },
    emptyText: {
        fontSize: 18,
        color: '#999',
        marginBottom: 5,
    },
    emptySubtext: {
        fontSize: 14,
        color: '#bbb',
    },
});
