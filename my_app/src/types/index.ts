
export interface TimetableEntry {
  [key: string]: string
}

export interface RegistrationEntry {
  courseCode: string
  courseName: string
  section: string
  regCount: number
}

export interface ClashEntry {
  course1: string
  course2: string
  day: string
  timeSlot: string
  room1: string
  room2: string
  commonSections: string[]
  clashingStudents: number
}
