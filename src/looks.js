/** The colours of the posters. `house` goes from the lowest houses to the highest, `far` is how strong the rest of the city stays. */
export const LOOKS = {
	night: {
		name: 'Night', ground: '#0c0a14', inside: '#151120', water: '#17395c', green: '#17372b',
		ways: {motor: '#ffd595', big: '#ffc37d', mid: '#dba56c', small: '#8f7159', lane: '#5b4c49', path: '#46594d', rail: '#7a7090', creek: '#2f6488'},
		house: ['#5a4a8c', '#7a5bb0', '#b069b4', '#ea8096', '#ffb27c', '#ffe6ae'], far: 0.36, title: '#fff4e2', small: '#b9aec9',
	},
	paper: {
		name: 'Paper', ground: '#f3eee4', inside: '#fbf8f1', water: '#c3d9e0', green: '#d3dfc0',
		ways: {motor: '#d98a5b', big: '#d9b48b', mid: '#dccbb0', small: '#e3dac8', lane: '#ebe4d6', path: '#c3cfae', rail: '#a49a8c', creek: '#a9c8d3'},
		house: ['#3b3632', '#332e2b', '#2a2623', '#211d1b', '#181513', '#0e0c0b'], far: 0.55, title: '#1c1917', small: '#575046',
	},
	ravine: {
		name: 'Ravine', ground: '#10211b', inside: '#142a21', water: '#1d5668', green: '#2f7a4f',
		ways: {motor: '#d7e8c4', big: '#b7cfa6', mid: '#86a583', small: '#4d6e5b', lane: '#365245', path: '#8fcf8a', rail: '#6f8a78', creek: '#3f93a8'},
		house: ['#c9d8bf', '#d6e2c9', '#e3ecd6', '#eff4e2', '#f8faee', '#ffffff'], far: 0.4, title: '#f3f9e9', small: '#a9c4ae',
	},
	blueprint: {
		name: 'Blueprint', ground: '#12356b', inside: '#163e7c', water: '#0e2a57', green: '#1a4a8a',
		ways: {motor: '#ffffff', big: '#dbe8ff', mid: '#a9c4f2', small: '#6f94d1', lane: '#4c74b6', path: '#4f7fc4', rail: '#8fb0e6', creek: '#7fa6e4'},
		house: ['#8fb2ea', '#a6c3f0', '#bfd4f6', '#d6e4fb', '#eaf2ff', '#ffffff'], far: 0.4, title: '#ffffff', small: '#b5cdf5',
	},
	brick: {
		name: 'Brick', ground: '#f6e6da', inside: '#fcf1e8', water: '#bfd3d6', green: '#d5d9b4',
		ways: {motor: '#c98b6b', big: '#dba988', mid: '#e4c0a6', small: '#ecd3bf', lane: '#f1dfcf', path: '#c4cba0', rail: '#b59a8a', creek: '#a7c3c7'},
		house: ['#c2553a', '#b4482f', '#a03c26', '#87301e', '#6b2517', '#4a1910'], far: 0.55, title: '#5a1f13', small: '#7a5444',
	},
	neon: {
		name: 'Neon', ground: '#07060d', inside: '#0f0b1c', water: '#0c1b3d', green: '#0d2430',
		ways: {motor: '#ff5fa2', big: '#ff7ab6', mid: '#b06bff', small: '#5b45a8', lane: '#3a2f73', path: '#245a6b', rail: '#7a6bd0', creek: '#2f7fb0'},
		house: ['#40307f', '#5a3fb0', '#8347d6', '#c94fd0', '#ff6aa8', '#ffcb7d'], far: 0.34, title: '#ffe3f1', small: '#a79bd6',
	},
};
