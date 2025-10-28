import { auth, db, storage } from "./firebase";
import {
  signOut,
  GoogleAuthProvider,
  signInWithPopup,
} from "firebase/auth";
import {
  collection,
  addDoc,
  getDocs,
  doc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
} from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import jsPDF from 'jspdf';

// Auth functions
export const logoutUser = () => signOut(auth);

export const signInWithGoogle = async () => {
  const provider = new GoogleAuthProvider();
  try {
    const result = await signInWithPopup(auth, provider);
    return result.user;
  } catch (error) {
    console.error("Error signing in with Google", error);
    throw error;
  }
};

// Firestore functions
export const addDocument = (collectionName: string, data: any) =>
  addDoc(collection(db, collectionName), data);

export const getDocuments = async (collectionName: string) => {
  const querySnapshot = await getDocs(collection(db, collectionName));
  return querySnapshot.docs.map(doc => ({
    id: doc.id,
    ...doc.data()
  }));
};

export const updateDocument = (collectionName: string, id: string, data: any) =>
  updateDoc(doc(db, collectionName, id), data);

export const deleteDocument = (collectionName: string, id: string) =>
  deleteDoc(doc(db, collectionName, id));

// Storage functions
export const uploadFile = async (file: File, path: string) => {
  const storageRef = ref(storage, path);
  await uploadBytes(storageRef, file);
  return getDownloadURL(storageRef);
};

// Report management functions
export interface ReportData {
  id?: string;
  userId: string;
  title: string;
  markdownContent: string;
  sections: Array<{
    id: string;
    heading: string;
    content: string;
    animationCode?: string;
    hasCustomCode?: boolean;
  }>;
  createdAt: Date;
  updatedAt: Date;
}

export const saveReport = async (reportData: Omit<ReportData, 'id' | 'createdAt' | 'updatedAt'>) => {
  const now = new Date();
  const data = {
    ...reportData,
    createdAt: now,
    updatedAt: now,
  };
  
  try {
    const docRef = await addDoc(collection(db, 'reports'), data);
    return { id: docRef.id, ...data };
  } catch (error) {
    console.error('Error saving report:', error);
    throw error;
  }
};

export const getUserReports = async (userId: string) => {
  try {
    const q = query(
      collection(db, 'reports'),
      where('userId', '==', userId),
      orderBy('updatedAt', 'desc')
    );
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    })) as ReportData[];
  } catch (error) {
    console.error('Error fetching user reports:', error);
    throw error;
  }
};

export const updateReport = async (reportId: string, reportData: Partial<ReportData>) => {
  try {
    const data = {
      ...reportData,
      updatedAt: new Date(),
    };
    await updateDoc(doc(db, 'reports', reportId), data);
    return { id: reportId, ...data };
  } catch (error) {
    console.error('Error updating report:', error);
    throw error;
  }
};

export const deleteReport = async (reportId: string) => {
  try {
    await deleteDoc(doc(db, 'reports', reportId));
  } catch (error) {
    console.error('Error deleting report:', error);
    throw error;
  }
};

// PDF Export functions
export const exportReportToPDF = (report: ReportData) => {
  try {
    const pdf = new jsPDF();
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const margin = 20;
    const contentWidth = pageWidth - (margin * 2);
    let yPosition = margin;

    // Helper function to add text with word wrapping
    const addText = (text: string, fontSize: number = 12, isBold: boolean = false) => {
      pdf.setFontSize(fontSize);
      if (isBold) {
        pdf.setFont(undefined, 'bold');
      } else {
        pdf.setFont(undefined, 'normal');
      }
      
      const lines = pdf.splitTextToSize(text, contentWidth);
      
      for (const line of lines) {
        if (yPosition + fontSize > pageHeight - margin) {
          pdf.addPage();
          yPosition = margin;
        }
        pdf.text(line, margin, yPosition);
        yPosition += fontSize * 0.5;
      }
      yPosition += fontSize * 0.3; // Add some spacing
    };

    // Add title
    addText(report.title, 18, true);
    yPosition += 10;

    // Add creation date
    const createdDate = new Date(report.createdAt).toLocaleDateString();
    addText(`Created: ${createdDate}`, 10);
    yPosition += 15;

    // Add sections
    report.sections.forEach((section, index) => {
      // Section heading
      addText(`${index + 1}. ${section.heading}`, 14, true);
      yPosition += 5;

      // Section content
      const cleanContent = section.content.replace(/\n\s*\n/g, '\n').trim();
      addText(cleanContent, 11);
      yPosition += 10;

      // Add animation note if present
      if (section.hasCustomCode && section.animationCode) {
        addText('📊 This section includes interactive animations', 10);
        yPosition += 5;
      }
    });

    // Generate filename
    const filename = `${report.title.replace(/[^a-z0-9]/gi, '_').toLowerCase()}_report.pdf`;
    
    // Save the PDF
    pdf.save(filename);
    
    return filename;
  } catch (error) {
    console.error('Error generating PDF:', error);
    throw error;
  }
};

export const exportCurrentReportToPDF = (title: string, markdownContent: string, sections: any[]) => {
  try {
    const pdf = new jsPDF();
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const margin = 20;
    const contentWidth = pageWidth - (margin * 2);
    let yPosition = margin;

    // Helper function to add text with word wrapping
    const addText = (text: string, fontSize: number = 12, isBold: boolean = false) => {
      pdf.setFontSize(fontSize);
      if (isBold) {
        pdf.setFont(undefined, 'bold');
      } else {
        pdf.setFont(undefined, 'normal');
      }
      
      const lines = pdf.splitTextToSize(text, contentWidth);
      
      for (const line of lines) {
        if (yPosition + fontSize > pageHeight - margin) {
          pdf.addPage();
          yPosition = margin;
        }
        pdf.text(line, margin, yPosition);
        yPosition += fontSize * 0.5;
      }
      yPosition += fontSize * 0.3; // Add some spacing
    };

    // Add title
    const reportTitle = title || 'Untitled Report';
    addText(reportTitle, 18, true);
    yPosition += 10;

    // Add current date
    const currentDate = new Date().toLocaleDateString();
    addText(`Generated: ${currentDate}`, 10);
    yPosition += 15;

    // Add sections
    sections.forEach((section, index) => {
      // Section heading
      addText(`${index + 1}. ${section.heading}`, 14, true);
      yPosition += 5;

      // Section content
      const cleanContent = section.content.replace(/\n\s*\n/g, '\n').trim();
      addText(cleanContent, 11);
      yPosition += 10;

      // Add animation note if present
      if (section.hasCustomCode && section.animationCode) {
        addText('📊 This section includes interactive animations', 10);
        yPosition += 5;
      }
    });

    // Generate filename
    const filename = `${reportTitle.replace(/[^a-z0-9]/gi, '_').toLowerCase()}_report.pdf`;
    
    // Save the PDF
    pdf.save(filename);
    
    return filename;
  } catch (error) {
    console.error('Error generating PDF:', error);
    throw error;
  }
};

