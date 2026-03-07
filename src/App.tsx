import React, {useEffect} from 'react';
import {AppState} from 'react-native';
import {GestureHandlerRootView} from 'react-native-gesture-handler';
import {SafeAreaProvider} from 'react-native-safe-area-context';
import {
  NavigationContainer,
  createNavigationContainerRef,
} from '@react-navigation/native';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import {
  createDrawerNavigator,
  type DrawerContentComponentProps,
} from '@react-navigation/drawer';
import type {RootStackParamList, DrawerParamList} from './types/navigation';
import GateScreen from './screens/GateScreen';
import DescriptionScreen from './screens/DescriptionScreen';
import LoginScreen from './screens/LoginScreen';
import MainMapScreen from './screens/MainMapScreen';
import AccountScreen from './screens/AccountScreen';
import PopularRoutesScreen from './screens/PopularRoutesScreen';
import DraftsScreen from './screens/DraftsScreen';
import CustomDrawerContent from './components/navigation/CustomDrawerContent';
import useAuthStore from './store/useAuthStore';

const Stack = createNativeStackNavigator<RootStackParamList>();
const Drawer = createDrawerNavigator<DrawerParamList>();
const navigationRef = createNavigationContainerRef<RootStackParamList>();

function renderDrawerContent(props: DrawerContentComponentProps) {
  return <CustomDrawerContent {...props} />;
}

function DrawerNavigator() {
  return (
    <Drawer.Navigator
      drawerContent={renderDrawerContent}
      screenOptions={{
        headerShown: false,
        drawerType: 'front',
        drawerStyle: {width: 300},
        swipeEnabled: true,
      }}>
      <Drawer.Screen name="MainMap" component={MainMapScreen} />
      <Drawer.Screen name="Account" component={AccountScreen} />
      <Drawer.Screen name="PopularRoutes" component={PopularRoutesScreen} />
      <Drawer.Screen name="Drafts" component={DraftsScreen} />
    </Drawer.Navigator>
  );
}

export default function App(): React.JSX.Element {
  const isLoggedIn = useAuthStore(s => s.isLoggedIn);

  useEffect(() => {
    const sub = AppState.addEventListener('change', state => {
      if (state !== 'active' || isLoggedIn || !navigationRef.isReady()) {
        return;
      }

      const current = navigationRef.getCurrentRoute()?.name;
      if (current !== 'Description') {
        navigationRef.reset({
          index: 0,
          routes: [{name: 'Description'}],
        });
      }
    });

    return () => sub.remove();
  }, [isLoggedIn]);

  return (
    <GestureHandlerRootView style={{flex: 1}}>
      <SafeAreaProvider>
        <NavigationContainer ref={navigationRef}>
          <Stack.Navigator
            initialRouteName="Gate"
            screenOptions={{headerShown: false, animation: 'none'}}>
            <Stack.Screen name="Gate" component={GateScreen} />
            <Stack.Screen name="Description" component={DescriptionScreen} />
            <Stack.Screen name="Login" component={LoginScreen} />
            <Stack.Screen
              name="Main"
              component={DrawerNavigator}
              options={{gestureEnabled: false}}
            />
          </Stack.Navigator>
        </NavigationContainer>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
