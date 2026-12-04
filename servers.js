const BASE_WHITELIST_CONFIG = {
  "remarks": " Белый список",
  "meta": {
    "serverDescription": "WLVPN"
  },
  "log": {
    "loglevel": "warning"
  },
  "inbounds": [
    {
      "tag": "socks-in",
      "port": 10808,
      "listen": "127.0.0.1",
      "protocol": "socks",
      "settings": {
        "auth": "noauth",
        "udp": true
      },
      "sniffing": {
        "enabled": true,
        "destOverride": [
          "http",
          "tls",
          "quic"
        ]
      }
    },
    {
      "tag": "http-in",
      "port": 10809,
      "listen": "127.0.0.1",
      "protocol": "http",
      "settings": {},
      "sniffing": {
        "enabled": true,
        "destOverride": [
          "http",
          "tls",
          "quic"
        ]
      }
    }
  ],
  "dns": {
    "hosts": {
      "ads.x5.ru": "91.206.100.25",
      "ligastavok.ru": "178.248.232.191",
      "sub-edge-05-1g.whitenw.net": "185.86.145.223",
      "sub-edge-08-1g.xrent.cloud": "87.242.94.254"
    },
    "servers": [
      "1.1.1.1",
      "1.0.0.1"
    ],
    "queryStrategy": "UseIP"
  },
  "observatory": {
    "subjectSelector": [
      "whitelist-"
    ],
    "probeURL": "https://www.gstatic.com/generate_204",
    "probeInterval": "1m",
    "enableConcurrency": true
  },
  "routing": {
    "domainStrategy": "AsIs",
    "balancers": [
      {
        "tag": "balancer-whitelist",
        "selector": [
          "whitelist-"
        ],
        "strategy": {
          "type": "leastPing"
        }
      }
    ],
    "rules": [
      {
        "type": "field",
        "ip": [
          "geoip:private"
        ],
        "outboundTag": "direct"
      },
      {
        "type": "field",
        "network": "tcp,udp",
        "balancerTag": "balancer-whitelist"
      }
    ]
  },
  "outbounds": [
    {
      "tag": "whitelist-1",
      "protocol": "vless",
      "settings": {
        "vnext": [
          {
            "address": "assets59.mega-play.app",
            "port": 443,
            "users": [
              {
                "id": "b8a0974b-7d22-4636-99c8-6d7b277ef2e2",
                "encryption": "none",
                "flow": "xtls-rprx-vision"
              }
            ]
          }
        ]
      },
      "streamSettings": {
        "network": "tcp",
        "security": "reality",
        "realitySettings": {
          "fingerprint": "firefox",
          "serverName": "assets59.mega-play.app",
          "publicKey": "NXuW25g9WpE81q1tjzM_Q5CuiuyNefinY_NWNsMXOUE",
          "shortId": "4ec1810508cd7623",
          "spiderX": "/"
        }
      }
    },
    {
      "tag": "whitelist-2",
      "protocol": "vless",
      "settings": {
        "vnext": [
          {
            "address": "185.178.208.140",
            "port": 443,
            "users": [
              {
                "id": "b8a0974b-7d22-4636-99c8-6d7b277ef2e2",
                "encryption": "mlkem768x25519plus.native.0rtt.JYjPCEOhBnNWRbEL_sx8Iugem-txGNW3SGCu7erEjjeWh7eaynlG3fOaUARhcwgergUxMwQA38cOqzR7g-iQ1XS3dWk66oKg3iMdsspWS2WZYomz60ACIwiIPTWoAgBFd6xpjuSGIYpkW8iqWpwFyCaFzPrEJlgM9zW86Je_rYygnBya7IB-CMlIsehWyqu6QZg4_9Mt5vhcmDc_aNq8xBoqeccoTsgHtfqlPIjOXbi6VRk_KTbFiJaZtBicsSywmNoad_MdmqYo5QkmR3dTeNypDIJ0-5O_BQVRhtFXgCauHMJu_lWHZPs-HshWC8wIH5cRgFeillMuKOVYdSA3RON4iImRmfU-H5KBRWau2PrGAhdqjelvpTqpN8VWYnwnpcRAf0xXMlhu3wJK4yiazGVmfgXGm8dCeVfAGuhUfgnN-bRjsQnFnJd7z9IXWVN5xbAK0xx-4pmaL0ZFVMygSTO0L8moN6w4LApr32O3g2SMKztUeOmGKHObuDOGneeDrlUgQXBZAKFOPPl7MsQ2OUJAGelcyHgvctQoFyLBywxFw8tfGTt61nKK0lplX6dHSsI6TeVWvutzksOgMCFG9yIuX3d0TNCM2-Q-vYGaOrUEW4VLTUOEp8PM5uCSIqgIaOUDYUuUVAJzIlkSpkR41YO76vwc2AwIsylMxCB7O8O3YHChlVYl0uW7R3Isv3ajWHutVrbNrZGiIHAQdTUYp0HIUEeC6XTJawAQleet4GRoj0oO-sNkEnxGd6RYLbe-NYxpnLA0K1gBlJIuTfRdYIDEdFdiYaIvBlkCaIFp2rZuSkmJeJIiW4qQgodNxoJpkBlpukVzY4XPkgUPWGBlQZJE8llIweBx8GNgnxWKxux4ikAaSnWB1XQ9tkWxDGtmr6e-sZRRAaJTSXRnW9tsSfyI4QsGIpZxd-pWNHJarRcqrMs_ZtCIfGpu6Bwla5xQYsRF-GYB8eV39tV5hDEwCLuR06YNHnY0HOLIMXwEfZKJ9uuE1Zq8OHm6e1u-a7uoWATD0yWOhsG100q1c5iWQLJ8kiE4CBxLptqrIsMCw4dVdrMlYqtPuhEVwfqKM8M7t-Cm1kECcjdSTIwvzmd2I_iFjMJoO1wVFNWHmdxwaZeyLVC0u6IUKhuu1Ye1V6E6YSJrjBlj9Km_20MUjdhQ2_M4abecceKLSRyAKcLOy2BWkRoFWFaJJJkfmsapihqNwqWEU-Q-Pzqb46d7f5Q9_WpHIxCLdfFYqccnLTYO4yc7SbOusoob2KxYs8fH6DK8HDWwKCAqfTpDUjKODtu62-Zvdoys1DzKiwWb4jdFJrB3PWoTm4S77MAP7ccfdGNir5BDZaeJJVQtGju2mVvCcVcH38GTAYHKvLYPevhr7OiL9KAJwcAFGGEm8EnAukltqvoZgRMGvJt0yIAeLAe9DAFMUVRHgXI_IZAywYR7WdwQJ-nLXTEYh5QJYQcE97CO7VjF0xiahywZKisaeSZGyqS7AC1gHurKHjGvccBPVpxDeVcL4HdQVxGLiQaYdpgiBmXVxUUmdOcGtPRWp05LKOQ5xFz6AJD3A_GQjvNYdas",
                "flow": ""
              }
            ]
          }
        ]
      },
      "streamSettings": {
        "network": "ws",
        "security": "tls",
        "tlsSettings": {
          "serverName": "ws.4ch.pro",
          "fingerprint": "firefox",
          "alpn": [
            "http/1.1"
          ]
        },
        "wsSettings": {
          "path": "/v2/updates/bf106e2ea8622d2f61f6a9",
          "headers": {
            "Host": "ws.4ch.pro"
          },
          "heartbeatPeriod": 30
        }
      },
      "mux": {
        "enabled": true,
        "concurrency": 8,
        "xudpConcurrency": 16,
        "xudpProxyUDP443": "reject"
      }
    },
    {
      "tag": "whitelist-3",
      "protocol": "vless",
      "settings": {
        "vnext": [
          {
            "address": "194.55.239.109",
            "port": 443,
            "users": [
              {
                "id": "b8a0974b-7d22-f243-99c8-6d7b277ef2e2",
                "encryption": "none"
              }
            ]
          }
        ]
      },
      "streamSettings": {
        "network": "grpc",
        "security": "reality",
        "realitySettings": {
          "fingerprint": "firefox",
          "serverName": "cloud.4ch.pro",
          "publicKey": "zpG3tgdseNoxANrk4Ec0TLRrnJ_8KU2DVu1a3hqDeyg",
          "shortId": "3b78ffb4514cfc4b",
          "spiderX": "/"
        },
        "grpcSettings": {
          "serviceName": "x5.lk.v1.AccountService"
        }
      }
    },
    {
      "tag": "whitelist-4",
      "protocol": "vless",
      "settings": {
        "vnext": [
          {
            "address": "46.8.210.199",
            "port": 8444,
            "users": [
              {
                "id": "b8a0974b-7d22-4636-99c8-6d7b277ef2e2",
                "encryption": "none",
                "flow": "xtls-rprx-vision"
              }
            ]
          }
        ]
      },
      "streamSettings": {
        "network": "tcp",
        "security": "reality",
        "realitySettings": {
          "fingerprint": "firefox",
          "serverName": "wl9.4ch.pro",
          "publicKey": "L7wE4G9NM0Qxi-z58Jlx0Ao0ddriAnjVkKe4wFWWIG0",
          "shortId": "ac0a5e6844805fc8",
          "spiderX": "/"
        }
      }
    },
    {
      "tag": "whitelist-5",
      "protocol": "vless",
      "settings": {
        "vnext": [
          {
            "address": "assets57.mega-play.app",
            "port": 443,
            "users": [
              {
                "id": "b8a0974b-7d22-4636-99c8-6d7b277ef2e2",
                "encryption": "none",
                "flow": "xtls-rprx-vision"
              }
            ]
          }
        ]
      },
      "streamSettings": {
        "network": "tcp",
        "security": "reality",
        "realitySettings": {
          "fingerprint": "firefox",
          "serverName": "assets57.mega-play.app",
          "publicKey": "6RW54R1rJu0oqvh_Ag5WAYYnyDiclypogyU79nCBMUo",
          "shortId": "eef4ec246e2defa8",
          "spiderX": "/"
        }
      }
    },
    {
      "tag": "whitelist-6",
      "protocol": "vless",
      "settings": {
        "vnext": [
          {
            "address": "185.178.208.167",
            "port": 443,
            "users": [
              {
                "id": "b8a0974b-7d22-4636-99c8-6d7b277ef2e2",
                "encryption": "mlkem768x25519plus.native.0rtt.ZTVz9hFazcYZnwYXQtgWxbofSaOwZsMIDZWhRdeRLEgzR3EGU9NG2OxL6tYhAA1K44CiMvSEDLt-jmFGy8IY9eXF2uB391m2BYF4hXK6dxOSiBRzHsRiQzgNGWy5zcOKh8FSvVAUh0pWmFpuPIleTEI3NBQWyRunAdhQqgVbPYKRfAHIUeud7WaznWFo2IFtOTAzmCd0JtKwgFGzZMdSW1gx9ncfYiOumGw_FfJTpAe_HsuRmQiSFgyohqB6k4UwCdnMDSQHNbcf5WIekRNuoAe3tqt4nzKwjEoiSNRzP8lYhSbGxwt6d7otCedUYscs5waO6HtQy7OAmoDKTWtwexlYoAcVJPkQUnhTy1Afz8eaayckQuxDOHIeAYRqfysdx4RGGih9Luex1Tc_u0R5EuqW-SWXJrQ55BxdqicjK2ae0WXF7QyzA7h3KsLHneSCqFgKPBKe_TBwneixtYUENzBM3AyYnHkH_iZU_RhP9DxSvZt_Dzdjd1YUAplas9FoYQezHuNtTFcAvQUJ1yBOFMYMU2htlpc4INA1phAH4PsOfLyQhLUleTJeJZFfaGgjI9NT2IkE9qS_sNcF4Ehk2oatbyF_tQfBKwgqavQ4SlQ39rQ7jcm6tSAB1CuPPHlN2jU-3EZ7d1kiaNuLuUUp7ykItqi6AEAD1tpsI8TPRoA0eJQfaXdrp0urWwl_Q7OBF7ssLHxeGhGSH3bLhEV0URVsOvZZHFy_6Ag04rbCrCiNGnuOupFMj3wxTCNwawEuvTudmtTA0cs1H9FLWrPJyFJa7aNGHSa1C9eXW0JKAmcgxiZuuSlM5aG_0ZZgDqHJaYW4E5uYbyiLuym_43WZeasiu3ZMpaa-x1RHt2yY9vUC21jLOeCoePkv9vMZ4miP4uNdRYygu9sS17M7nAmxHeqAkjKDf3XHvdi8cVFbJ8g-mCsR0fxX5rxjyLUe3Wh9kxJCQ-oQlmhMyZZCo6mj_Es-VEJiL1qtL6avFcliXBMTs5OnyEu6tvVX9lW2LCYfpDk6dZl9hSrJtGNvGrI8_4t4qzeGRpiYJYF2GWei-tiTgKZmYkN-V2oTLceHVYEiNsbMWuhcf-ARBFiO3Hwc08kYoDJjXdgP45QaB7Z75ZvCKrKf3WuZ49AZfKGtxOJNuASjJGVfTGynFTCXIeV1T8kKzwMRXaySIGU0-lwrtQdgFApcG3TELwmGwpJ0PKcBc9nDpQuRT-hiS1HLggqwCekFyBTHAtlzyfycsTMPFaymbrNGT3Yf7iaHSKjFKQUMOvwQW9ga3xC1T0RbJLV3SzrJMbdMKEnFAZbBzgYFdLWNVEVPq0UjQlsybpkymflwwgByJhbBVURAkdXKZLVs17OveRS0GqdRxJOhQWAuvSxgc1hAqQAXrAOG5OUC7XIEq-YuxWMcz8S_xHtooQiW70cLWPzMawytoeGKwchzlvrH-5A1XepeMCjEvhpGwVWUfraP3dDM8rSfrAC9CNVXAiMDmHmzKOS9bwNqqMA0lGzGzGAqGtx0LDMijnSTiJuSgnC3X939RlPBU4V3gG8aKTXiGTqEV2mq3i6ZQlJv_nQ",
                "flow": ""
              }
            ]
          }
        ]
      },
      "streamSettings": {
        "network": "ws",
        "security": "tls",
        "tlsSettings": {
          "serverName": "ws.4ch.pro",
          "fingerprint": "firefox",
          "alpn": [
            "http/1.1"
          ]
        },
        "wsSettings": {
          "path": "/v2/updates/bf106e2ea8622d2f61f6a9",
          "headers": {
            "Host": "ws.4ch.pro"
          },
          "heartbeatPeriod": 30
        }
      },
      "mux": {
        "enabled": true,
        "concurrency": 8,
        "xudpConcurrency": 16,
        "xudpProxyUDP443": "reject"
      }
    },
    {
      "tag": "whitelist-7",
      "protocol": "vless",
      "settings": {
        "vnext": [
          {
            "address": "46.8.210.199",
            "port": 8443,
            "users": [
              {
                "id": "b8a0974b-7d22-4636-99c8-6d7b277ef2e2",
                "encryption": "none",
                "flow": "xtls-rprx-vision"
              }
            ]
          }
        ]
      },
      "streamSettings": {
        "network": "tcp",
        "security": "reality",
        "realitySettings": {
          "fingerprint": "firefox",
          "serverName": "wl5.4ch.pro",
          "publicKey": "JiMQz87-fl8bc-ToiFfw6AptkkW3qFUNCyiGlzjPyAw",
          "shortId": "152388b9be6bc4f4",
          "spiderX": "/"
        }
      }
    },
    {
      "tag": "whitelist-8",
      "protocol": "vless",
      "settings": {
        "vnext": [
          {
            "address": "188.225.37.72",
            "port": 443,
            "users": [
              {
                "id": "b8a0974b-7d22-f242-99c8-6d7b277ef2e2",
                "encryption": "none",
                "flow": "xtls-rprx-vision"
              }
            ]
          }
        ]
      },
      "streamSettings": {
        "network": "tcp",
        "security": "reality",
        "realitySettings": {
          "fingerprint": "firefox",
          "serverName": "wl27.4ch.pro",
          "publicKey": "p1uCYmIME2c3dseM4phm9a6aMwM02OxP-bWqBtj1YCk",
          "shortId": "a07f10de99560b75",
          "spiderX": "/"
        }
      }
    },
    {
      "tag": "whitelist-9",
      "protocol": "vless",
      "settings": {
        "vnext": [
          {
            "address": "188.225.36.45",
            "port": 443,
            "users": [
              {
                "id": "b8a0974b-7d22-f242-99c8-6d7b277ef2e2",
                "encryption": "none",
                "flow": "xtls-rprx-vision"
              }
            ]
          }
        ]
      },
      "streamSettings": {
        "network": "tcp",
        "security": "reality",
        "realitySettings": {
          "fingerprint": "firefox",
          "serverName": "wl29.4ch.pro",
          "publicKey": "kScHLG2nX3pOANhS1gArGC2PMiZMch_ZTkg8dJyixho",
          "shortId": "b03f723a287d9339",
          "spiderX": "/"
        }
      }
    },
    {
      "tag": "whitelist-10",
      "protocol": "vless",
      "settings": {
        "vnext": [
          {
            "address": "188.225.47.178",
            "port": 443,
            "users": [
              {
                "id": "b8a0974b-7d22-4636-99c8-6d7b277ef2e2",
                "encryption": "none",
                "flow": "xtls-rprx-vision"
              }
            ]
          }
        ]
      },
      "streamSettings": {
        "network": "tcp",
        "security": "reality",
        "realitySettings": {
          "fingerprint": "firefox",
          "serverName": "wl26.4ch.pro",
          "publicKey": "LpDKpTXSH5wZAfkSYoINlFAYzGI2AiEfdpFbiUAekQo",
          "shortId": "439a6bd97870c88a",
          "spiderX": "/"
        }
      }
    },
    {
      "tag": "whitelist-11",
      "protocol": "vless",
      "settings": {
        "vnext": [
          {
            "address": "46.8.21.89",
            "port": 12443,
            "users": [
              {
                "id": "6c2f9546-1508-4d08-aa1d-c8871265899f",
                "encryption": "none",
                "flow": ""
              }
            ]
          }
        ]
      },
      "streamSettings": {
        "network": "xhttp",
        "security": "reality",
        "realitySettings": {
          "serverName": "ligastavok.ru",
          "fingerprint": "chrome",
          "publicKey": "kDEc42JBZxig3BrLD3V1ofs3oJZk15-ANWN-rM0JW10",
          "shortId": "f28145401b4f633a",
          "spiderX": "/"
        },
        "xhttpSettings": {
          "host": "",
          "mode": "auto",
          "path": "/"
        }
      }
    },
    {
      "tag": "whitelist-12",
      "protocol": "vless",
      "settings": {
        "vnext": [
          {
            "address": "sub-edge-05-1g.whitenw.net",
            "port": 20001,
            "users": [
              {
                "id": "6c2f9546-1508-4d08-aa1d-c8871265899f",
                "encryption": "none",
                "flow": ""
              }
            ]
          }
        ]
      },
      "streamSettings": {
        "network": "xhttp",
        "security": "reality",
        "realitySettings": {
          "serverName": "ligastavok.ru",
          "fingerprint": "chrome",
          "publicKey": "kDEc42JBZxig3BrLD3V1ofs3oJZk15-ANWN-rM0JW10",
          "shortId": "f28145401b4f633a",
          "spiderX": "/"
        },
        "xhttpSettings": {
          "host": "",
          "mode": "auto",
          "path": "/"
        },
        "sockopt": {
          "domainStrategy": "UseIP"
        }
      }
    },
    {
      "tag": "whitelist-13",
      "protocol": "vless",
      "settings": {
        "vnext": [
          {
            "address": "sub-edge-08-1g.xrent.cloud",
            "port": 10488,
            "users": [
              {
                "id": "6c2f9546-1508-4d08-aa1d-c8871265899f",
                "encryption": "none",
                "flow": ""
              }
            ]
          }
        ]
      },
      "streamSettings": {
        "network": "xhttp",
        "security": "reality",
        "realitySettings": {
          "serverName": "ligastavok.ru",
          "fingerprint": "chrome",
          "publicKey": "kDEc42JBZxig3BrLD3V1ofs3oJZk15-ANWN-rM0JW10",
          "shortId": "f28145401b4f633a",
          "spiderX": "/"
        },
        "xhttpSettings": {
          "host": "",
          "mode": "auto",
          "path": "/"
        },
        "sockopt": {
          "domainStrategy": "UseIP"
        }
      }
    },
    {
      "tag": "whitelist-14",
      "protocol": "vless",
      "settings": {
        "vnext": [
          {
            "address": "sub-edge-08-1g.xrent.cloud",
            "port": 10488,
            "users": [
              {
                "id": "6c2f9546-1508-4d08-aa1d-c8871265899f",
                "encryption": "none",
                "flow": ""
              }
            ]
          }
        ]
      },
      "streamSettings": {
        "network": "xhttp",
        "security": "reality",
        "realitySettings": {
          "serverName": "ads.x5.ru",
          "fingerprint": "firefox",
          "publicKey": "nF9ItO4OJ6i2jJ3rEWpsrQokMAp7rCaO5pGqLCS_bFs",
          "shortId": "ab465f2860d26fa9",
          "spiderX": "/"
        },
        "xhttpSettings": {
          "host": "",
          "mode": "auto",
          "path": "/"
        },
        "sockopt": {
          "domainStrategy": "UseIP"
        },
        "finalmask": {
          "tcp": [
            {
              "type": "fragment",
              "settings": {
                "packets": "tlshello",
                "length": "10-20",
                "delay": "0"
              }
            }
          ]
        }
      }
    },
    {
      "tag": "whitelist-15",
      "protocol": "vless",
      "settings": {
        "vnext": [
          {
            "address": "sub-edge-05-1g.whitenw.net",
            "port": 20001,
            "users": [
              {
                "id": "6c2f9546-1508-4d08-aa1d-c8871265899f",
                "encryption": "none",
                "flow": ""
              }
            ]
          }
        ]
      },
      "streamSettings": {
        "network": "xhttp",
        "security": "reality",
        "realitySettings": {
          "serverName": "ads.x5.ru",
          "fingerprint": "firefox",
          "publicKey": "nF9ItO4OJ6i2jJ3rEWpsrQokMAp7rCaO5pGqLCS_bFs",
          "shortId": "ab465f2860d26fa9",
          "spiderX": "/"
        },
        "xhttpSettings": {
          "host": "",
          "mode": "auto",
          "path": "/"
        },
        "sockopt": {
          "domainStrategy": "UseIP"
        },
        "finalmask": {
          "tcp": [
            {
              "type": "fragment",
              "settings": {
                "packets": "tlshello",
                "length": "10-20",
                "delay": "0"
              }
            }
          ]
        }
      }
    },
    {
      "tag": "direct",
      "protocol": "freedom",
      "settings": {}
    },
    {
      "tag": "block",
      "protocol": "blackhole",
      "settings": {}
    }
  ]
};

const DUPLICATE_LABELS = [
  "🇩🇪 Германия",
  "🇳🇱 Нидерланды",
  "🇵🇱 Польша",
  "🇫🇮 Финляндия",
  "🇷🇺 Россия",
  "🇸🇪 Швеция",
  "🇯🇵 Япония",
  "🇨🇳 Китай",
  "Белый список #1",
  "Белый список #2",
  "Белый список #3",
  "Белый список #4",
  "Белый список #5",
  "Белый список #6"
];

function cloneWithLabel(label) {
  const copy = structuredClone(BASE_WHITELIST_CONFIG);
  copy.remarks = label;
  copy.meta = { ...(copy.meta || {}), serverDescription: "WLVPN" };
  return copy;
}

export const SERVERS = [
  cloneWithLabel("⚡ Автовыбор"),
  ...DUPLICATE_LABELS.map((label) => cloneWithLabel(label))
];

export function getExpiredServerArray() {
  return [
    {
      "remarks": "Подписка истекла 🚫",
      "meta": {
        "serverDescription": "WLVPN"
      },
      "log": {
        "loglevel": "none"
      },
      "inbounds": [],
      "outbounds": [
        {
          "tag": "expired-null",
          "protocol": "vless",
          "settings": {
            "vnext": [
              {
                "address": "127.0.0.1",
                "port": 0,
                "users": [
                  {
                    "id": "00000000-0000-0000-0000-000000000000",
                    "encryption": "none"
                  }
                ]
              }
            ]
          }
        }
      ]
    }
  ];
}