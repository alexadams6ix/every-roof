/** The colours of the posters. `high` goes from the lowest houses to the highest, `built` from the oldest to the newest,
 *  `far` is how strong the rest of the city stays. */
export const LOOKS = {
	night: {
		name: 'Night', ground: '#0c0a14', inside: '#151120', water: '#17395c', green: '#17372b', sand: '#54473c',
		ways: {motor: '#ffd595', big: '#ffc37d', mid: '#dba56c', small: '#8f7159', lane: '#5b4c49', path: '#46594d', rail: '#7a7090', creek: '#2f6488'},
		high: ['#5a4a8c', '#7a5bb0', '#b069b4', '#ea8096', '#ffb27c', '#ffe6ae'],
		built: ['#ffe9b8', '#ffb67a', '#ea7a90', '#a562b4', '#5f5fc0', '#3a9fd8'], far: 0.36, title: '#fff4e2', small: '#b9aec9',
	},
	paper: {
		name: 'Paper', ground: '#f3eee4', inside: '#fbf8f1', water: '#c3d9e0', green: '#d3dfc0', sand: '#ead6a8',
		ways: {motor: '#d98a5b', big: '#d9b48b', mid: '#dccbb0', small: '#e3dac8', lane: '#ebe4d6', path: '#c3cfae', rail: '#a49a8c', creek: '#a9c8d3'},
		high: ['#6e655b', '#4b443d', '#37312c', '#27221e', '#181512', '#0b0908'],
		built: ['#5c140a', '#a83a20', '#dd8340', '#a3a07c', '#5b8d98', '#1c5670'], far: 0.55, title: '#1c1917', small: '#575046',
	},
	ravine: {
		name: 'Ravine', ground: '#10211b', inside: '#142a21', water: '#1d5668', green: '#2f7a4f', sand: '#8f8a5a',
		ways: {motor: '#d7e8c4', big: '#b7cfa6', mid: '#86a583', small: '#4d6e5b', lane: '#365245', path: '#8fcf8a', rail: '#6f8a78', creek: '#3f93a8'},
		high: ['#8fae96', '#b3cbab', '#d0dfbf', '#e6eed3', '#f5f8e4', '#ffffff'],
		built: ['#fff0bd', '#f5c06a', '#e58d5a', '#b9d08f', '#6fbf9f', '#4aa8cf'], far: 0.4, title: '#f3f9e9', small: '#a9c4ae',
	},
	blueprint: {
		name: 'Blueprint', ground: '#12356b', inside: '#163e7c', water: '#0e2a57', green: '#1a4a8a', sand: '#4a74b8',
		ways: {motor: '#ffffff', big: '#dbe8ff', mid: '#a9c4f2', small: '#6f94d1', lane: '#4c74b6', path: '#4f7fc4', rail: '#8fb0e6', creek: '#7fa6e4'},
		high: ['#7ea5e6', '#9dbcf0', '#bcd2f7', '#d8e6fc', '#edf4ff', '#ffffff'],
		built: ['#ffffff', '#ffe3a3', '#ffb469', '#c9b6e6', '#8fb8f5', '#4d93ee'], far: 0.4, title: '#ffffff', small: '#b5cdf5',
	},
	brick: {
		name: 'Brick', ground: '#f6e6da', inside: '#fcf1e8', water: '#bfd3d6', green: '#d5d9b4', sand: '#efcf98',
		ways: {motor: '#c98b6b', big: '#dba988', mid: '#e4c0a6', small: '#ecd3bf', lane: '#f1dfcf', path: '#c4cba0', rail: '#b59a8a', creek: '#a7c3c7'},
		high: ['#cf6d50', '#b84c32', '#9f3c26', '#822e1c', '#642315', '#42160c'],
		built: ['#521509', '#a03520', '#d96f45', '#d3a77c', '#86a09a', '#3d7484'], far: 0.55, title: '#5a1f13', small: '#7a5444',
	},
	neon: {
		name: 'Neon', ground: '#07060d', inside: '#0f0b1c', water: '#0c1b3d', green: '#0d2430', sand: '#432a4c',
		ways: {motor: '#ff5fa2', big: '#ff7ab6', mid: '#b06bff', small: '#5b45a8', lane: '#3a2f73', path: '#245a6b', rail: '#7a6bd0', creek: '#2f7fb0'},
		high: ['#40307f', '#5a3fb0', '#8347d6', '#c94fd0', '#ff6aa8', '#ffcb7d'],
		built: ['#ffe08a', '#ff9a5c', '#ff5fa2', '#b14fe0', '#5a5cf0', '#22c3e6'], far: 0.34, title: '#ffe3f1', small: '#a79bd6',
	},
};
