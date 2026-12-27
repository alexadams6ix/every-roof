/** An address can name a place: /new-york#greenpoint. The word after the # is only compared with our own list. */
export const named = places => places.find(place => place.file === location.hash.slice(1))?.file;

/** Makes the address lead back to this place. */
export const name = file => history.replaceState(null, '', `#${file}`);

export const onNew = then => addEventListener('hashchange', then);
