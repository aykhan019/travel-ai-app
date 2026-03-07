import React from 'react';
import {GestureHandlerRootView} from 'react-native-gesture-handler';
import {SafeAreaProvider} from 'react-native-safe-area-context';
import {NavigationContainer} from '@react-navigation/native';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import {createDrawerNavigator} from '@react-navigation/drawer';
import type {RootStackParamList, DrawerParamList} from './types/navigation';
import GateScreen from './screens/GateScreen';
import DescriptionScreen from './screens/DescriptionScreen';
import LoginScreen from './screens/LoginScreen';
import MainMapScreen from './screens/MainMapScreen';
import AccountScreen from './screens/AccountScreen';
import PopularRoutesScreen from './screens/PopularRoutesScreen';
import DraftsScreen from './screens/DraftsScreen';
import CustomDrawerContent from './components/navigation/CustomDrawerContent';

const Stack = createNativeStackNavigator<RootStackParamList>();
const Drawer = createDrawerNavigator<DrawerParamList>();

function DrawerNavigator() {
  return (
    <Drawer.Navigator
      drawerContent={props => <CustomDrawerContent {...props} />}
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
  return (
    <GestureHandlerRootView style={{flex: 1}}>
      <SafeAreaProvider>
        <NavigationContainer>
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
