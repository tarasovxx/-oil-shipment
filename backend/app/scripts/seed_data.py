from app.utils.data_loader import write_json


def main() -> None:
    write_json(
        "process_flow.json",
        {
            "stages": [
                {"id": "request", "name_ru": "Заявка", "name_en": "Request"},
                {"id": "gate", "name_ru": "Пропуск", "name_en": "Gate pass"},
                {"id": "scale", "name_ru": "Весы", "name_en": "Weighing"},
                {"id": "loading", "name_ru": "Налив", "name_en": "Loading"},
                {"id": "paperwork", "name_ru": "Оформление", "name_en": "Paperwork"},
                {"id": "exit", "name_ru": "Выезд", "name_en": "Exit"},
            ]
        },
    )

    write_json(
        "monitoring_metrics.json",
        {
            "cpu_load": 0.37,
            "ram_usage": 0.64,
            "network_in_mbps": 18.2,
            "network_out_mbps": 11.9,
            "services": {"api": "up", "db": "up", "plc": "up"},
        },
    )

    write_json(
        "anomalies.json",
        {
            "items": [
                {
                    "id": "a-100",
                    "type": "metric",
                    "model": "AutoEncoder",
                    "severity": "high",
                    "probability": 0.89,
                    "source": "Zabbix",
                    "hint_ru": "Проверьте сеть между PLC и сервером",
                    "hint_en": "Check network between PLC and server",
                },
                {
                    "id": "a-101",
                    "type": "cv",
                    "model": "CV",
                    "severity": "medium",
                    "probability": 0.77,
                    "source": "CCTV",
                    "hint_ru": "Оператор отсутствует на посту",
                    "hint_en": "Operator absent at the post",
                },
            ]
        },
    )

    write_json(
        "documents.json",
        {
            "ttn": {"template": "v1", "available": True},
            "quality_passport": {"template": "v1", "available": True},
            "archive": {
                "count": 3,
                "items": [
                    {"id": "doc-001", "type": "ttn", "date": "2025-08-01"},
                    {"id": "doc-002", "type": "passport", "date": "2025-08-05"},
                    {"id": "doc-003", "type": "ttn", "date": "2025-08-10"},
                ],
            },
        },
    )

    write_json(
        "security_events.json",
        {
            "siem": [
                {"id": "e-200", "event": "login_failed", "source": "vpn", "count": 12},
                {"id": "e-201", "event": "policy_violation", "source": "ngfw", "count": 3},
            ],
            "ngfw": [
                {"id": "f-300", "action": "block", "ip": "10.2.3.4"},
                {"id": "f-301", "action": "allow", "ip": "10.2.3.55"},
            ],
        },
    )

    write_json(
        "netflow.json",
        {
            "top_talkers": [
                {"src": "10.1.1.10", "dst": "10.1.2.20", "bps": 12000000},
                {"src": "10.1.1.11", "dst": "10.1.2.30", "bps": 8500000},
            ]
        },
    )

    write_json(
        "media_external.json",
        {
            "items": [
                {"name": "HLS Demo", "url": "https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8", "kind": "hls"},
                {"name": "Big Buck Bunny", "url": "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4", "kind": "mp4"}
            ]
        }
    )


if __name__ == "__main__":
    main()


