#!/bin/bash

# Axis2 SOAP请求测试脚本

SERVICE_URL="http://localhost:8090/axis2/services/PersonWebService"

echo "======= Axis2 SOAP 调用测试 ======="

# 1. 创建Person
echo -e "\n1. 创建Person（赵六，35岁，男）"
curl -X POST ${SERVICE_URL} \
  -H "Content-Type: text/xml; charset=utf-8" \
  -H "SOAPAction: urn:createPerson" \
  -d '<?xml version="1.0" encoding="UTF-8"?>
<soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/"
                  xmlns:ser="http://service.example.com">
   <soapenv:Header/>
   <soapenv:Body>
      <ser:createPerson>
         <ser:name>赵六</ser:name>
         <ser:age>35</ser:age>
         <ser:gender>true</ser:gender>
      </ser:createPerson>
   </soapenv:Body>
</soapenv:Envelope>'

# 2. 调用sayHello
echo -e "\n\n2. 调用sayHello"
curl -X POST ${SERVICE_URL} \
  -H "Content-Type: text/xml; charset=utf-8" \
  -H "SOAPAction: urn:sayHello" \
  -d '<?xml version="1.0" encoding="UTF-8"?>
<soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/"
                  xmlns:ser="http://service.example.com">
   <soapenv:Header/>
   <soapenv:Body>
      <ser:sayHello>
         <ser:name>赵六</ser:name>
      </ser:sayHello>
   </soapenv:Body>
</soapenv:Envelope>'

# 3. 获取年龄
echo -e "\n\n3. 获取年龄"
curl -X POST ${SERVICE_URL} \
  -H "Content-Type: text/xml; charset=utf-8" \
  -H "SOAPAction: urn:getAge" \
  -d '<?xml version="1.0" encoding="UTF-8"?>
<soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/"
                  xmlns:ser="http://service.example.com">
   <soapenv:Header/>
   <soapenv:Body>
      <ser:getAge>
         <ser:name>赵六</ser:name>
      </ser:getAge>
   </soapenv:Body>
</soapenv:Envelope>'

# 4. 设置年龄
echo -e "\n\n4. 设置年龄为36"
curl -X POST ${SERVICE_URL} \
  -H "Content-Type: text/xml; charset=utf-8" \
  -H "SOAPAction: urn:setAge" \
  -d '<?xml version="1.0" encoding="UTF-8"?>
<soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/"
                  xmlns:ser="http://service.example.com">
   <soapenv:Header/>
   <soapenv:Body>
      <ser:setAge>
         <ser:name>赵六</ser:name>
         <ser:age>36</ser:age>
      </ser:setAge>
   </soapenv:Body>
</soapenv:Envelope>'

# 5. 再次获取年龄
echo -e "\n\n5. 再次获取年龄（验证修改）"
curl -X POST ${SERVICE_URL} \
  -H "Content-Type: text/xml; charset=utf-8" \
  -H "SOAPAction: urn:getAge" \
  -d '<?xml version="1.0" encoding="UTF-8"?>
<soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/"
                  xmlns:ser="http://service.example.com">
   <soapenv:Header/>
   <soapenv:Body>
      <ser:getAge>
         <ser:name>赵六</ser:name>
      </ser:getAge>
   </soapenv:Body>
</soapenv:Envelope>'

# 6. 获取名字
echo -e "\n\n6. 获取名字"
curl -X POST ${SERVICE_URL} \
  -H "Content-Type: text/xml; charset=utf-8" \
  -H "SOAPAction: urn:getName" \
  -d '<?xml version="1.0" encoding="UTF-8"?>
<soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/"
                  xmlns:ser="http://service.example.com">
   <soapenv:Header/>
   <soapenv:Body>
      <ser:getName>
         <ser:personName>赵六</ser:personName>
      </ser:getName>
   </soapenv:Body>
</soapenv:Envelope>'

# 7. 获取性别
echo -e "\n\n7. 获取性别"
curl -X POST ${SERVICE_URL} \
  -H "Content-Type: text/xml; charset=utf-8" \
  -H "SOAPAction: urn:getGender" \
  -d '<?xml version="1.0" encoding="UTF-8"?>
<soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/"
                  xmlns:ser="http://service.example.com">
   <soapenv:Header/>
   <soapenv:Body>
      <ser:getGender>
         <ser:name>赵六</ser:name>
      </ser:getGender>
   </soapenv:Body>
</soapenv:Envelope>'

echo -e "\n\n======= 测试完成 ======="
