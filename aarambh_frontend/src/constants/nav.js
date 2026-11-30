// Keys of the section links shown in the public navbars (landing page and
// blog header). Add a key back (e.g. 'faq') to show that link again.
export const VISIBLE_NAV_KEYS = ['blog'];

export const filterNavLinks = (links) =>
  links.filter((link) => VISIBLE_NAV_KEYS.includes(link.key));
