// Tells TypeScript that standard .css side-effect imports are valid
declare module '*.css';

// (Optional) If you also use CSS modules (like styles.module.css), this adds type support for them
declare module '*.module.css' {
  const classes: { readonly [key: string]: string };
  export default classes;
}