import type { Municipality } from "@/features/establishment/institution/api/types/location"

export const MUNICIPALITIES: Municipality[] = [
  {
    // Municipio de los establecimientos del prototipo (IE Central, IE San José).
    id: 68001,
    code: "68001",
    name: "Bucaramanga",
    department: {
      id: 68,
      name: "Santander",
    },
  },
  {
    id: 13001,
    code: "13001",
    name: "Cartagena",
    department: {
      id: 13,
      name: "Bolívar",
    },
  },
  {
    id: 8001,
    code: "08001",
    name: "Barranquilla",
    department: {
      id: 8,
      name: "Atlántico",
    },
  },
  {
    id: 11001,
    code: "11001",
    name: "Bogotá",
    department: {
      id: 11,
      name: "Bogotá D.C.",
    },
  },
]
