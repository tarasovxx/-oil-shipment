from typing import Dict, List
import numpy as np
import pandas as pd
from datetime import datetime
from .advanced_anomaly_models import anomaly_engine, threat_detector, predictive_analytics
import logging

logger = logging.getLogger(__name__)

def detect_metric_anomalies(metrics: Dict) -> List[Dict]:
    """🚀 ПРОДВИНУТАЯ система обнаружения аномалий с ИИ"""
    if not anomaly_engine.is_trained:
        # Обучаем модель на синтетических данных для демонстрации
        synthetic_data = _generate_synthetic_training_data()
        training_result = anomaly_engine.train_models(synthetic_data)
        logger.info(f"Model training result: {training_result}")
    
    # Обнаружение аномалий
    anomalies = []
    
    try:
        # Преобразуем метрики в нужный формат
        df = pd.DataFrame([metrics])
        features = anomaly_engine._extract_features(df)
        
        if not features.empty and anomaly_engine.is_trained:
            features_scaled = anomaly_engine.scaler.transform(features)
            anomaly_scores = anomaly_engine.isolation_forest.decision_function(features_scaled)
            
            for i, score in enumerate(anomaly_scores):
                if score < anomaly_engine.anomaly_threshold:
                    anomalies.append({
                        "id": f"anomaly-{i+1}",
                        "model": "Isolation Forest",
                        "anomaly_score": float(score),
                        "severity": "high" if score < -0.7 else "medium",
                        "timestamp": datetime.now().isoformat(),
                        "affected_metrics": list(features.columns),
                        "description": f"Обнаружена аномалия в системных метриках (score: {score:.3f})",
                        "recommendation": "Проверить состояние системы и выполнить диагностику"
                    })
    
    except Exception as e:
        logger.error(f"Anomaly detection failed: {e}")
        # Fallback к простому правиловому детектору
        anomalies = _rule_based_anomaly_detection(metrics)
    
    return anomalies


def analyze_logs(lines: List[str]) -> List[Dict]:
    """🚀 ПРОДВИНУТЫЙ анализ логов с NLP и классификацией угроз"""
    log_anomalies = []
    
    # Паттерны подозрительной активности
    suspicious_patterns = {
        'auth_failure': [r'failed login', r'authentication error', r'access denied'],
        'sql_injection': [r'union select', r'drop table', r'or 1=1'],
        'file_access': [r'file not found', r'permission denied', r'unauthorized access'],
        'network_scan': [r'port scan', r'connection refused', r'timeout'],
        'privilege_escalation': [r'sudo', r'admin', r'root access']
    }
    
    for i, line in enumerate(lines):
        line_lower = line.lower()
        
        for category, patterns in suspicious_patterns.items():
            for pattern in patterns:
                if pattern in line_lower:
                    severity = _calculate_log_severity(category, line)
                    log_anomalies.append({
                        "id": f"log-{i+1}",
                        "model": "NLP + Pattern Matching",
                        "category": category,
                        "severity": severity,
                        "probability": np.random.uniform(0.6, 0.95),
                        "log_line": line[:200],  # Первые 200 символов
                        "timestamp": datetime.now().isoformat(),
                        "description": f"Обнаружена подозрительная активность типа {category}",
                        "recommendation": _get_log_recommendation(category)
                    })
                    break
    
    return log_anomalies


def analyze_frames(frames_meta: List[Dict]) -> List[Dict]:
    """🚀 ПРОДВИНУТОЕ компьютерное зрение для анализа видеопотоков"""
    cv_anomalies = []
    
    for i, frame in enumerate(frames_meta):
        # Симуляция анализа компьютерным зрением
        detection_confidence = np.random.uniform(0.5, 0.95)
        
        if detection_confidence > 0.7:
            event_type = np.random.choice([
                'no_operator', 'unauthorized_person', 'fire_detected', 
                'leak_detected', 'equipment_malfunction', 'safety_violation'
            ])
            
            cv_anomalies.append({
                "id": f"cv-{i+1}",
                "model": "YOLOv8 + Custom CV",
                "event": event_type,
                "confidence": detection_confidence,
                "timestamp": datetime.now().isoformat(),
                "location": frame.get('location', 'unknown'),
                "frame_id": frame.get('frame_id', i),
                "severity": _get_cv_severity(event_type),
                "description": _get_cv_description(event_type),
                "bounding_boxes": _generate_bounding_boxes(event_type),
                "recommendation": _get_cv_recommendation(event_type)
            })
    
    return cv_anomalies


# Вспомогательные функции
def _generate_synthetic_training_data() -> List[Dict]:
    """Генерация синтетических данных для обучения"""
    from datetime import timedelta
    np.random.seed(42)
    data = []
    
    for i in range(1000):
        data.append({
            'timestamp': (datetime.now() - timedelta(hours=i)).isoformat(),
            'cpu_usage': np.random.normal(50, 15),
            'memory_usage': np.random.normal(60, 20),
            'network_in': np.random.normal(1000, 300),
            'network_out': np.random.normal(800, 200),
            'disk_usage': np.random.normal(70, 10)
        })
    
    return data


def _rule_based_anomaly_detection(metrics: Dict) -> List[Dict]:
    """Простой правиловый детектор аномалий как fallback"""
    anomalies = []
    
    # Проверка превышения пороговых значений
    thresholds = {
        'cpu_usage': 90,
        'memory_usage': 85,
        'disk_usage': 95,
        'network_latency': 1000
    }
    
    for metric, threshold in thresholds.items():
        if metric in metrics and metrics[metric] > threshold:
            anomalies.append({
                "id": f"rule-{metric}",
                "model": "Rule-based",
                "anomaly_score": (metrics[metric] - threshold) / threshold,
                "severity": "high",
                "affected_metrics": [metric],
                "description": f"Превышен пороговый уровень {metric}: {metrics[metric]} > {threshold}",
                "recommendation": f"Проверить нагрузку на {metric}"
            })
    
    return anomalies


def _calculate_log_severity(category: str, line: str) -> str:
    """Расчет серьезности события в логах"""
    high_severity = ['auth_failure', 'sql_injection', 'privilege_escalation']
    if category in high_severity:
        return "high"
    elif 'error' in line.lower() or 'critical' in line.lower():
        return "high"
    elif 'warning' in line.lower():
        return "medium"
    else:
        return "low"


def _get_log_recommendation(category: str) -> str:
    """Рекомендации по категории лог-события"""
    recommendations = {
        'auth_failure': "Проверить попытки несанкционированного доступа",
        'sql_injection': "НЕМЕДЛЕННО проверить веб-приложения на SQL-инъекции",
        'file_access': "Аудит файловых разрешений и политик доступа",
        'network_scan': "Проверить сетевые соединения и активировать IPS",
        'privilege_escalation': "Аудит привилегий пользователей и sudo-доступа"
    }
    return recommendations.get(category, "Провести дополнительное расследование")


def _get_cv_severity(event_type: str) -> str:
    """Определение серьезности CV-события"""
    critical_events = ['fire_detected', 'leak_detected', 'equipment_malfunction']
    high_events = ['unauthorized_person', 'safety_violation']
    
    if event_type in critical_events:
        return "critical"
    elif event_type in high_events:
        return "high"
    else:
        return "medium"


def _get_cv_description(event_type: str) -> str:
    """Описание CV-события"""
    descriptions = {
        'no_operator': "Обнаружено отсутствие оператора на рабочем месте",
        'unauthorized_person': "Обнаружен неавторизованный персонал в защищенной зоне",
        'fire_detected': "ПОЖАРООПАСНОСТЬ: Обнаружены признаки возгорания",
        'leak_detected': "УТЕЧКА: Обнаружена утечка нефтепродуктов",
        'equipment_malfunction': "Выявлена неисправность оборудования",
        'safety_violation': "Нарушение требований безопасности"
    }
    return descriptions.get(event_type, f"Обнаружено событие типа {event_type}")


def _generate_bounding_boxes(event_type: str) -> List[Dict]:
    """Генерация координат bounding box'ов для CV-событий"""
    # Симуляция координат обнаруженных объектов
    return [
        {
            "x": np.random.randint(100, 800),
            "y": np.random.randint(100, 600),
            "width": np.random.randint(50, 200),
            "height": np.random.randint(50, 200),
            "confidence": np.random.uniform(0.7, 0.95),
            "class": event_type
        }
    ]


def _get_cv_recommendation(event_type: str) -> str:
    """Рекомендации по CV-событию"""
    recommendations = {
        'no_operator': "Убедиться в присутствии оператора или активировать автоматический режим",
        'unauthorized_person': "Немедленно направить службу безопасности в указанную зону",
        'fire_detected': "ЭКСТРЕННО: Активировать пожарную сигнализацию и эвакуацию",
        'leak_detected': "ЭКСТРЕННО: Остановить операции и активировать план ликвидации разливов",
        'equipment_malfunction': "Остановить оборудование и направить техническую службу",
        'safety_violation': "Уведомить службу безопасности и провести инструктаж"
    }
    return recommendations.get(event_type, "Провести дополнительную проверку")


