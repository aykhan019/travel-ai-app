import 'react-native-gesture-handler/jestSetup';

jest.mock('react-native-config', () => ({
  MAPBOX_PUBLIC_TOKEN: 'pk.test-token',
  API_BASE_URL: 'http://localhost:3000',
}));

jest.mock('@react-navigation/drawer', () => {
  const React = require('react');

  const createDrawerNavigator = () => ({
    Navigator: ({children}) => React.createElement(React.Fragment, null, children),
    Screen: ({children}) => React.createElement(React.Fragment, null, children),
  });

  return {
    __esModule: true,
    createDrawerNavigator,
  };
});

jest.mock('@rnmapbox/maps', () => {
  const React = require('react');
  const {View} = require('react-native');

  const Mock = ({children}) => React.createElement(View, null, children);

  return {
    __esModule: true,
    default: {
      setAccessToken: jest.fn(),
      StyleURL: {
        Dark: 'mapbox://styles/mapbox/dark-v11',
        Street: 'mapbox://styles/mapbox/streets-v12',
      },
      MapView: Mock,
      Camera: Mock,
      UserLocation: Mock,
      MarkerView: Mock,
      ShapeSource: Mock,
      LineLayer: Mock,
    },
  };
});

jest.mock('@gorhom/bottom-sheet', () => {
  const React = require('react');
  const {View, FlatList} = require('react-native');

  const BottomSheet = ({children}) => React.createElement(View, null, children);

  return {
    __esModule: true,
    default: BottomSheet,
    BottomSheetFlatList: FlatList,
  };
});
