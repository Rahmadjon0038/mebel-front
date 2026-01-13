import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import Login from '../screens/Login';
import Register from '../screens/Register';
import Home from '../screens/Home';
import CategoryDetails from '../screens/CategoryDetails';
import AdminPanel from '../screens/AdminPanel';
import { useAuth } from '../hooks/Auth';

const Stack = createNativeStackNavigator();

const BootScreen = () => (
  <View style={styles.bootContainer}>
    <ActivityIndicator size="large" color="#111" />
    <Text style={styles.bootText}>Iltimos, kuting...</Text>
  </View>
);

export default function RootNavigator() {
  const { isBootstrapping } = useAuth();

  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {isBootstrapping ? (
          <Stack.Screen name="Boot" component={BootScreen} />
        ) : (
          <>
            <Stack.Screen name="Home" component={Home} />
            <Stack.Screen name="CategoryDetails" component={CategoryDetails} />
            <Stack.Screen name="AdminPanel" component={AdminPanel} />
            <Stack.Screen name="Login" component={Login} />
            <Stack.Screen name="Register" component={Register} />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  bootContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
  },
  bootText: {
    marginTop: 12,
    fontSize: 16,
    color: '#555',
  },
});
