import type { Metadata, Viewport } from 'next';
import './globals.css';
export const metadata: Metadata = { title: 'Avant-Pose, votre dossier de mairie', description: 'Une adresse et quelques cotes : Avant-Pose remplit le Cerfa et dessine les plans de votre déclaration préalable.', robots: { index: false, follow: false } };
export const viewport: Viewport = { width: 'device-width', initialScale: 1 };
export default function Layout({ children }: { children: React.ReactNode }) { return <html lang="fr"><body>{children}</body></html>; }
