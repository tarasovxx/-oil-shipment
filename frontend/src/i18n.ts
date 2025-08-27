import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'

const resources = {
  en: {
    translation: {
      app: { title: 'Gazprom Neft - Autonomous Oil Products Shipment System' },
      tabs: {
        home: 'Home',
        process: 'Shipment Process',
        monitoring: 'System Monitoring',
        map: 'Map',
        security: 'Cybersecurity',
        ai: 'AI Anomaly Detection',
        topology: 'Network Topology',
        autonomous: 'Autonomous Mode',
        bcp: 'Business Continuity'
      },
      pages: {
        process: 'Shipment Process',
        monitoring: 'Monitoring',
        ai: 'Anomalies and AI',
        documents: 'Documents',
        security: 'Security & SIEM'
      }
    }
  },
  ru: {
    translation: {
      app: { title: 'Газпром нефть - Автономная система отгрузки нефтепродуктов' },
      tabs: {
        home: 'Главная',
        process: 'Процесс отгрузки',
        monitoring: 'Мониторинг системы',
        map: 'Карта',
        security: 'Кибербезопасность',
        ai: 'ИИ-детекция аномалий',
        topology: 'Сетевая топология',
        autonomous: 'Автономный режим',
        bcp: 'Непрерывность бизнеса'
      },
      pages: {
        process: 'Процесс отгрузки',
        monitoring: 'Мониторинг',
        ai: 'Аномалии и ИИ',
        documents: 'Документы',
        security: 'ИБ и SIEM'
      }
    }
  }
}

i18n
  .use(initReactI18next)
  .init({
    resources,
    lng: 'ru',
    fallbackLng: 'en',
    interpolation: { escapeValue: false }
  })

export default i18n


